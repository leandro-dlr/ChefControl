import { test, expect } from '@playwright/test';
import { catalog } from './fixtures';
import { PROFILE_KEY } from '../src/utils/profile';

let runtimeErrors;
let externalRequests;
test.beforeEach(async ({ page }) => {
  runtimeErrors = [];
  externalRequests = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.route('**/*', route => {
    if (!['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname)) {
      externalRequests.push(route.request().url());
      return route.abort();
    }
    return route.fallback();
  });
  await page.route('**/api/catalogo', route => route.fulfill({ json: catalog }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
});

test.afterEach(() => {
  expect(runtimeErrors).toEqual([]);
  expect(externalRequests).toEqual([]);
});

async function minimalSetup(page, name = 'Ana Souza') {
  await page.getByLabel('Nome Completo').fill(name);
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('button', { name: 'Concluir configuração' }).click();
  await expect(page.getByRole('heading', { name: `Olá, ${name}!`, exact: true })).toBeVisible();
}

test('primeiro uso preserva as respostas entre etapas e após recarregar', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Seu espaço de trabalho' })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.getByLabel('Nome Completo').fill('  Renata Oliveira  ');
  await page.getByLabel('Nome de Exibição na Cozinha').fill('Rê');
  await page.getByLabel('E-mail de Contato').fill('renata@example.com');
  await page.getByLabel('Cargo na Operação').selectOption('Confeiteiro Sênior de Produção');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByLabel('Nome da Confeitaria / Ateliê').fill('Ateliê da Renata');
  await page.getByLabel('CNPJ', { exact: true }).fill('12.345.678/0001-95');
  await page.getByLabel('Endereço', { exact: true }).fill('Rua das Flores, 100');
  await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await expect(page.getByLabel('Nome de Exibição na Cozinha')).toHaveValue('Rê');
  await expect(page.getByLabel('E-mail de Contato')).toHaveValue('renata@example.com');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByLabel('Nome da Confeitaria / Ateliê')).toHaveValue('Ateliê da Renata');
  await page.getByRole('button', { name: 'Concluir configuração' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Rê!' })).toBeVisible();
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), PROFILE_KEY);
  expect(stored).toMatchObject({ version: 1, name: 'Renata Oliveira', displayName: 'Rê', business: 'Ateliê da Renata', document: '12.345.678/0001-95', address: 'Rua das Flores, 100' });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Rê!' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Configuração inicial' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await expect(page.getByLabel('Nome Completo')).toHaveValue('Renata Oliveira');
  await expect(page.getByLabel('Cargo na Operação')).toHaveValue('Confeiteiro Sênior de Produção');
  await page.getByRole('button', { name: 'Dados da Confeitaria' }).click();
  await expect(page.getByLabel('Endereço', { exact: true })).toHaveValue('Rua das Flores, 100');
});

test('nome é obrigatório e os dados de contato e da confeitaria são opcionais', async ({ page }) => {
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Como podemos chamar você?' })).toBeVisible();
  expect(await page.getByLabel('Nome Completo').evaluate(el => el.validity.valueMissing)).toBe(true);
  await page.getByLabel('Nome Completo').fill('   ');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Informe seu nome completo.');
  await minimalSetup(page);
  await expect(page.getByRole('button', { name: 'Sair', exact: true })).toHaveCount(0);
});

test('alterações do perfil atualizam o administrador, as iniciais e a saudação', async ({ page, isMobile }) => {
  await minimalSetup(page);
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await page.getByLabel('Nome Completo').fill('João Oliveira');
  await page.getByLabel('Nome de Exibição na Cozinha').fill('João');
  await page.getByLabel('Cargo na Operação').selectOption('Gestor de Faturamento & Loja');
  await page.getByRole('button', { name: 'Salvar Alterações' }).click();
  if (!isMobile) {
    const sidebar = page.getByRole('button', { name: 'Abrir perfil e configurações' });
    await expect(sidebar).toContainText('João');
    await expect(sidebar).toContainText('JO');
    await expect(sidebar).toContainText('Gestor de Faturamento & Loja');
  }
  await page.getByRole('navigation', { name: 'Navegação principal', exact: true }).getByRole('button', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Olá, João!' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, João!' })).toBeVisible();
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await expect(page.getByLabel('Nome Completo')).toHaveValue('João Oliveira');
  await expect(page.getByRole('button', { name: 'Segurança & Acesso' })).toHaveCount(0);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
});

test('descartar alterações preserva a identidade salva', async ({ page }) => {
  await minimalSetup(page);
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await page.getByLabel('Nome Completo').fill('Nome não salvo');
  await page.getByRole('button', { name: 'Descartar', exact: true }).click();
  await expect(page.getByLabel('Nome Completo')).toHaveValue('Ana Souza');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Ana Souza!' })).toBeVisible();
});

test('perfil existente é reaproveitado sem repetir a configuração', async ({ page }) => {
  await page.evaluate(key => localStorage.setItem(key, JSON.stringify({ name: 'Luciana Alves', displayName: 'Lu', email: 'lu@example.com', business: 'Doces da Lu', stock: false })), PROFILE_KEY);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Lu!' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Configuração inicial' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Editar perfil local' }).click();
  await expect(page.getByLabel('Nome Completo')).toHaveValue('Luciana Alves');
  await page.getByRole('button', { name: 'Notificações & Alertas' }).click();
  await expect(page.getByRole('checkbox', { name: 'Estoque Crítico' })).not.toBeChecked();
  await page.getByRole('button', { name: 'Dados da Confeitaria' }).click();
  await expect(page.getByLabel('Nome da Confeitaria / Ateliê')).toHaveValue('Doces da Lu');
});

test('armazenamento inválido permite refazer e persistir a configuração', async ({ page }) => {
  await page.evaluate(key => localStorage.setItem(key, '{invalid'), PROFILE_KEY);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Seu espaço de trabalho' })).toBeVisible();
  await minimalSetup(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Olá, Ana Souza!' })).toBeVisible();
});

test('falha ao salvar mantém a configuração aberta com os dados preenchidos', async ({ page }) => {
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Sem espaço', 'QuotaExceededError');
      return original.call(this, name, value);
    };
  }, PROFILE_KEY);
  await page.getByLabel('Nome Completo').fill('Ana Souza');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByLabel('Nome da Confeitaria / Ateliê').fill('Ateliê da Ana');
  await page.getByRole('button', { name: 'Concluir configuração' }).click();
  await expect(page.getByRole('alert')).toContainText('Não foi possível salvar neste dispositivo.');
  await expect(page.getByRole('form', { name: 'Configuração inicial' })).toBeVisible();
  await expect(page.getByLabel('Nome da Confeitaria / Ateliê')).toHaveValue('Ateliê da Ana');
  expect(await page.evaluate(key => localStorage.getItem(key), PROFILE_KEY)).toBeNull();
});
