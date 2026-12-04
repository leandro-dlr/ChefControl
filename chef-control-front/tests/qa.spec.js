import { test, expect } from '@playwright/test';
import { catalog, testProfile } from './fixtures';
import { PROFILE_KEY } from '../src/utils/profile';

const flour = { id: 6, nome: 'Farinha', unidade: 'g', quantidade: 100, quantidadeEmbalagem: 100, precoEmbalagem: 10, custo: 0.1, alertaBaixo: 10 };
const product = { id: 3, nome: 'Bolo da casa', precoVenda: 2, custoCalculado: 3, vendasMes: 1, preparo: '', ingredientes: [{ insumoId: 6, quantidade: 30, unidade: 'g' }] };
const order = { id: 9, cliente: 'Ana', status: 'pendente', dataEntrega: '2099-12-01', total: 2, itens: 'Bolo da casa' };
let requests;

test.beforeEach(async ({ page }) => {
  requests = [];
  await page.addInitScript(({ key, profile }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(profile));
  }, { key: PROFILE_KEY, profile: testProfile });
  const data = { ...catalog, insumos: [flour], produtos: [product], pedidos: [order], entradas: [] };
  await page.route('**/api/**', route => {
    const request = route.request();
    if (request.method() !== 'GET') requests.push({ method: request.method(), url: request.url(), body: request.postDataJSON() });
    return route.fulfill({ json: data });
  });
  await page.goto('/');
});

const navigate = (page, name) => page.getByRole('navigation', { name: 'Navegação principal', exact: true }).getByRole('button', { name: new RegExp('^' + name) }).click();

for (const locale of ['pt-BR', 'en-US']) {
  test.describe(locale, () => {
    test.use({ locale });
    test(`preço digitado no padrão brasileiro é entendido em ${locale}`, async ({ page }) => {
      await navigate(page, 'Insumos');
      await page.getByRole('button', { name: /Registrar Entrada/ }).first().click();
      const dialog = page.getByRole('dialog');
      const price = dialog.getByLabel('Preço por embalagem');
      for (const [text, expected] of [['10,50', '10.5'], ['10.50', '10.5'], ['1.050,00', '1050']]) {
        await price.fill(text);
        expect(await price.evaluate(el => el.validationMessage), text).toBe('');
        await expect(price).toHaveValue(text);
        await dialog.getByLabel(/Conteúdo/).fill('1000');
        await dialog.getByLabel(/Quantidade recebida/).fill('1');
        await expect(dialog).toContainText(Number(expected).toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
      }
      for (const [text, message] of [['1.000', /ambíguo/], ['abc', /Digite um número/], ['-3', /mínimo/], ['', /Preencha este campo/]]) {
        await price.fill(text);
        expect(await price.evaluate(el => el.validationMessage), text).toMatch(message);
      }
    });
  });
}

test('excluir pedido pede confirmação e oferece devolver o estoque', async ({ page }) => {
  await navigate(page, 'Pedidos');
  await page.getByRole('button', { name: 'Excluir pedido #9 de Ana' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('checkbox')).toBeChecked();
  expect(requests).toEqual([]);
  await dialog.getByRole('button', { name: 'Excluir', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(requests[0].method).toBe('DELETE');
  expect(requests[0].url).toContain('/api/pedidos/9?devolverEstoque=true');
});

test('prejuízo aparece como alerta e exige segundo clique para salvar', async ({ page }) => {
  await navigate(page, 'Produtos');
  await expect(page.getByRole('article').getByText('Prejuízo', { exact: true })).toBeVisible();
  await expect(page.getByText('Nenhum com lucro')).toBeVisible();
  await page.getByRole('button', { name: 'Ver Ficha', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Editar Receita', exact: true }).click();
  await dialog.getByRole('button', { name: 'Salvar Alterações', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Salvar com prejuízo' })).toBeVisible();
  expect(requests).toEqual([]);
  await dialog.getByRole('button', { name: 'Salvar com prejuízo' }).click();
  await expect(dialog).toHaveCount(0);
  expect(requests).toHaveLength(1);
});

test('pedido em montagem sobrevive à troca de tela e pode ser descartado', async ({ page }) => {
  await navigate(page, 'Pedidos');
  await page.getByRole('button', { name: /Novo Pedido/ }).first().click();
  await page.locator('#order-phone').fill('(85) 98765-4321');
  await navigate(page, 'Produtos');
  await navigate(page, 'Pedidos');
  await page.getByRole('button', { name: /Novo Pedido/ }).first().click();
  await expect(page.locator('#order-phone')).toHaveValue('(85) 98765-4321');
  await page.getByRole('button', { name: 'Descartar Rascunho' }).click();
  await expect(page.locator('#order-phone')).toHaveValue('');
});
