import { test, expect } from '@playwright/test';
import { catalog, testProfile } from './fixtures';
import { PROFILE_KEY } from '../src/utils/profile';

const flour = { id: 6, nome: 'Farinha', unidade: 'g', quantidade: 100, quantidadeEmbalagem: 100, precoEmbalagem: 10, custo: 0.1, alertaBaixo: 10 };
const product = { id: 3, nome: 'Bolo da casa', precoVenda: 20, custoCalculado: 3, vendasMes: 0, preparo: 'Misturar e assar.', ingredientes: [{ insumoId: 6, quantidade: 30, unidade: 'g' }] };
let runtimeErrors;

test.beforeEach(async ({ page }) => {
  runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.addInitScript(({ key, profile }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(profile));
  }, { key: PROFILE_KEY, profile: testProfile });
});
test.afterEach(() => expect(runtimeErrors).toEqual([]));

const navigate = (page, name) => page.getByRole('navigation', { name: 'Navegação principal', exact: true }).getByRole('button', { name, exact: true }).click();

test('ganho salvo atualiza sugestões, preserva preços e permite escolher o valor final da receita', async ({ page }) => {
  let current = { ...catalog, insumos: [flour], produtos: [product] };
  let savedRecipe;
  await page.route('**/api/catalogo', route => route.fulfill({ json: current }));
  await page.route('**/api/produtos/3', route => {
    savedRecipe = route.request().postDataJSON();
    current = { ...current, produtos: [{ ...product, ...savedRecipe }] };
    return route.fulfill({ json: current });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await page.getByRole('button', { name: 'Precificação' }).click();
  await page.getByLabel('Ganho sobre o custo (%)').fill('75.5');
  await expect(page.getByLabel('Exemplo de preço sugerido')).toContainText(/R\$\s*17,55/);
  await page.getByRole('button', { name: 'Salvar Alterações', exact: true }).click();
  await navigate(page, 'Produtos');
  const card = page.getByRole('article');
  await expect(card.getByLabel('Preço sugerido do produto')).toContainText(/R\$\s*5,27/);
  await expect(card.getByLabel('Preço sugerido do produto')).toContainText('75,5%');
  await expect(card.getByText('R$ 20,00', { exact: true })).toBeVisible();
  await card.getByRole('button', { name: 'Ver Ficha', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Valor de venda sugerido:')).toContainText(/R\$\s*5,27/);
  await dialog.getByRole('button', { name: 'Editar Receita', exact: true }).click();
  const price = dialog.getByLabel('Preço de venda');
  await expect(price).toHaveValue('20');
  expect(await price.evaluate(el => Boolean(document.getElementById('recipe-method').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await dialog.getByLabel('Quantidade usada').fill('60');
  await expect(dialog.getByRole('region', { name: 'Resumo de precificação' })).toContainText(/R\$\s*10,53/);
  await expect(price).toHaveValue('20');
  await dialog.getByLabel('Quantidade usada').fill('30');
  await dialog.getByRole('button', { name: 'Usar preço sugerido', exact: true }).click();
  await expect(price).toHaveValue('5.27');
  await price.fill('6.80');
  await dialog.getByRole('button', { name: 'Salvar Alterações', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(savedRecipe.precoVenda).toBe(6.8);
  await page.reload();
  await navigate(page, 'Produtos');
  await expect(card.getByLabel('Preço sugerido do produto')).toContainText(/R\$\s*5,27/);
  await expect(card.getByText('R$ 6,80', { exact: true })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).markupPercent, PROFILE_KEY)).toBe(75.5);
});

test('receita incompleta não oferece sugestão e descartar a porcentagem mantém o ganho salvo', async ({ page }) => {
  await page.route('**/api/catalogo', route => route.fulfill({ json: { ...catalog, insumos: [flour], produtos: [product] } }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await page.getByRole('button', { name: 'Precificação' }).click();
  await page.getByLabel('Ganho sobre o custo (%)').fill('120');
  await page.getByRole('button', { name: 'Descartar', exact: true }).click();
  await expect(page.getByLabel('Ganho sobre o custo (%)')).toHaveValue('50');
  await navigate(page, 'Produtos');
  await page.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Usar preço sugerido' })).toBeDisabled();
  await expect(dialog.getByLabel('Preço de venda')).toHaveValue('');
  await dialog.getByRole('button', { name: 'Adicionar Insumo' }).click();
  await dialog.getByLabel('Insumo 1', { exact: true }).selectOption('6');
  await expect(dialog.getByRole('button', { name: 'Usar preço sugerido' })).toBeDisabled();
  await dialog.getByLabel('Quantidade usada').fill('30');
  await expect(dialog.getByRole('region', { name: 'Resumo de precificação' })).toContainText(/R\$\s*4,50/);
  await dialog.getByRole('button', { name: 'Usar preço sugerido' }).click();
  await expect(dialog.getByLabel('Preço de venda')).toHaveValue('4.50');
  await dialog.getByLabel('Quantidade usada').fill('');
  await expect(dialog.getByRole('button', { name: 'Usar preço sugerido' })).toBeDisabled();
  await expect(dialog.getByLabel('Preço de venda')).toHaveValue('4.50');
});
