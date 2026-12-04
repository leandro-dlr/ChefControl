import { test, expect } from '@playwright/test';
import { catalog, testProfile } from './fixtures';
import { PROFILE_KEY } from '../src/utils/profile';

const flour = { id: 6, nome: 'Farinha de trigo', unidade: 'g', quantidade: 100, quantidadeEmbalagem: 100, precoEmbalagem: 10, custo: 0.1, alertaBaixo: 10 };
let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ key, profile }) => localStorage.setItem(key, JSON.stringify(profile)), { key: PROFILE_KEY, profile: testProfile });
});
test.afterEach(() => expect(errors).toEqual([]));

async function openView(page, name) {
  await page.getByRole('navigation', { name: 'Navegação principal', exact: true }).getByRole('button', { name: new RegExp(`^${name}`) }).click();
}

test('cadastra pacote de 100 g e salva receita que usa apenas 30 g por R$ 3', async ({ page }) => {
  let current = structuredClone(catalog);
  let stockBody;
  let recipeBody;
  const product = { id: 3, nome: 'Bolo de 30 g', precoVenda: 20, custoCalculado: 3, vendasMes: 0, preparo: '', ingredientes: [{ insumoId: 6, quantidade: 30, unidade: 'g' }] };
  await page.route('**/api/catalogo', route => route.fulfill({ json: current }));
  await page.route('**/api/entradas', route => {
    stockBody = route.request().postDataJSON();
    current = { ...current, insumos: [...catalog.insumos, flour] };
    return route.fulfill({ json: current });
  });
  await page.route('**/api/produtos', route => {
    recipeBody = route.request().postDataJSON();
    current = { ...current, produtos: [...catalog.produtos, product] };
    return route.fulfill({ json: current });
  });
  await page.goto('/');
  await openView(page, 'Insumos');
  await page.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Ingrediente / Material').selectOption('novo');
  await dialog.getByLabel('Nome do insumo').fill('Farinha de trigo');
  await dialog.getByLabel('Conteúdo por embalagem').fill('100');
  await dialog.getByLabel('Unidade de medida').selectOption('g');
  await dialog.getByLabel('Preço por embalagem').fill('10');
  await dialog.getByLabel('Quantidade recebida').fill('1');
  await expect(dialog.getByText('Estoque após entrada:')).toContainText('100 g');
  await dialog.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(stockBody).toMatchObject({ insumoId: 'novo', quantidade: 100, unidade: 'g', quantidadeEmbalagem: 100, precoEmbalagem: 10 });
  await openView(page, 'Produtos');
  await page.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  await dialog.getByLabel('Nome da receita').fill('Bolo de 30 g');
  await dialog.getByLabel('Preço de venda').fill('20');
  await dialog.getByRole('button', { name: 'Adicionar Insumo' }).click();
  await dialog.getByLabel('Insumo 1', { exact: true }).selectOption('6');
  await dialog.getByLabel('Quantidade usada').fill('30');
  await expect(dialog.getByLabel('Unidade', { exact: true })).toHaveValue('g');
  await expect(dialog.getByText('Custo desta porção:')).toContainText(/R\$\s*3,00/);
  await dialog.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(recipeBody.ingredientes).toEqual([{ insumoId: 6, quantidade: 30, unidade: 'g' }]);
  expect(recipeBody.custoCalculado).toBe(3);
  const article = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Bolo de 30 g', exact: true }) });
  await article.getByRole('button', { name: 'Ver Ficha' }).click();
  await expect(dialog.getByText('30 g de Farinha de trigo')).toBeVisible();
});

test('receita usa gramas de um estoque em kg e reabre sem perder a quantidade', async ({ page }) => {
  const kgFlour = { ...flour, unidade: 'kg', quantidade: 1, quantidadeEmbalagem: 1, precoEmbalagem: 8, custo: 8 };
  let current = { ...catalog, insumos: [kgFlour] };
  let body;
  const product = { id: 3, nome: 'Bolo', precoVenda: 20, custoCalculado: 0.24, vendasMes: 0, preparo: '', ingredientes: [{ insumoId: 6, quantidade: 0.03, unidade: 'kg' }] };
  await page.route('**/api/catalogo', route => route.fulfill({ json: current }));
  await page.route('**/api/produtos', route => {
    body = route.request().postDataJSON();
    current = { ...current, produtos: [product] };
    return route.fulfill({ json: current });
  });
  await page.goto('/');
  await openView(page, 'Produtos');
  await page.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Nome da receita').fill('Bolo');
  await dialog.getByLabel('Preço de venda').fill('20');
  await dialog.getByRole('button', { name: 'Adicionar Insumo' }).click();
  await dialog.getByLabel('Insumo 1', { exact: true }).selectOption('6');
  await dialog.getByLabel('Quantidade usada').fill('30');
  await expect(dialog.getByText('Custo desta porção:')).toContainText(/R\$\s*0,24/);
  await dialog.getByLabel('Unidade', { exact: true }).selectOption('kg');
  await expect(dialog.getByLabel('Quantidade usada')).toHaveValue('0,03');
  await dialog.getByLabel('Unidade', { exact: true }).selectOption('g');
  await expect(dialog.getByLabel('Quantidade usada')).toHaveValue('30');
  await dialog.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(body.ingredientes).toEqual([{ insumoId: 6, quantidade: 0.03, unidade: 'kg' }]);
  await page.getByRole('button', { name: 'Editar Receita', exact: true }).click();
  await expect(dialog.getByLabel('Quantidade usada')).toHaveValue('30');
  await expect(dialog.getByLabel('Unidade', { exact: true })).toHaveValue('g');
});

test('insumo antigo pede a interpretação do estoque antes de trocar unidades por gramas', async ({ page }) => {
  let body;
  await page.route('**/api/catalogo', route => route.fulfill({ json: catalog }));
  await page.route('**/api/entradas', route => {
    body = route.request().postDataJSON();
    return route.fulfill({ json: catalog });
  });
  await page.goto('/');
  await openView(page, 'Insumos');
  await page.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Unidade de medida').selectOption('g');
  await dialog.getByLabel('Conteúdo por embalagem').fill('395');
  await dialog.getByLabel('Preço por embalagem').fill('6.5');
  await dialog.getByLabel('Quantidade recebida').fill('1');
  await dialog.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  expect(body).toBeUndefined();
  await dialog.getByLabel('As quantidades atuais representam').selectOption('embalagens');
  await expect(dialog.getByText('Estoque após entrada:')).toContainText('6.320 g');
  await dialog.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(body).toMatchObject({ quantidade: 395, unidade: 'g', quantidadeEmbalagem: 395, conversaoEstoque: 'embalagens' });
});

test('troca de medida preserva o tamanho da embalagem e trata valores inválidos', async ({ page }) => {
  await page.route('**/api/catalogo', route => route.fulfill({ json: { ...catalog, insumos: [flour] } }));
  await page.goto('/');
  await openView(page, 'Insumos');
  await page.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Conteúdo por embalagem').fill('-1');
  await dialog.getByLabel('Unidade de medida').selectOption('kg');
  await expect(dialog.getByRole('alert')).toContainText('Informe uma quantidade válida.');
  await dialog.getByLabel('Conteúdo por embalagem').fill('100');
  await dialog.getByLabel('Unidade de medida').selectOption('kg');
  await expect(dialog.getByLabel('Conteúdo por embalagem')).toHaveValue('0,1');
  await dialog.getByLabel('Quantidade recebida').fill('1');
  await expect(dialog.getByText('Estoque após entrada:')).toContainText('0,2 kg');
});
