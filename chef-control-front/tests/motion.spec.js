import { test, expect } from '@playwright/test';
import { catalog, testProfile } from './fixtures';
import { PROFILE_KEY } from '../src/utils/profile';

async function enter(page) {
  await expect(page.getByRole('heading', { name: 'Olá, Marina!' })).toBeVisible();
}

function navigation(page) {
  return page.getByRole('navigation', { name: 'Navegação principal', exact: true });
}

async function profile(page, isMobile) {
  await (isMobile ? navigation(page).getByRole('button', { name: 'Perfil', exact: true }) : page.getByRole('button', { name: 'Abrir perfil e configurações' })).click();
}

let runtimeErrors = [];
test.beforeEach(async ({ page }) => {
  runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.addInitScript(({ key, profile }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(profile));
  }, { key: PROFILE_KEY, profile: testProfile });
  await page.route('**/api/catalogo', route => route.fulfill({ json: catalog }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
});

test.afterEach(() => { expect(runtimeErrors).toEqual([]); });

test('perfil salvo abre o painel diretamente sem autenticação', async ({ page }) => {
  await enter(page);
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sair', exact: true })).toHaveCount(0);
  await expect(page.getByRole('form', { name: 'Configuração inicial' })).toHaveCount(0);
});

test('navegação rápida mantém apenas a tela atual interativa e o indicador alinhado', async ({ page }) => {
  await enter(page);
  const nav = navigation(page);
  for (const name of ['Pedidos', 'Produtos', 'Insumos', 'Dashboard']) {
    await nav.getByRole('button', { name, exact: false }).click({ force: true });
  }
  await expect(page.getByRole('heading', { name: 'Olá, Marina!' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Controle de Estoque' })).toHaveCount(0);
  await expect(nav.locator('[data-selected="true"]')).toHaveCount(1);
  const clipping = await nav.locator('.selection-highlight').evaluate(el => getComputedStyle(el).clipPath);
  expect(clipping).toContain('inset(');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('modal retém o conteúdo durante a saída e restaura o foco ao fechar', async ({ page }) => {
  await enter(page);
  await navigation(page).getByRole('button', { name: 'Produtos', exact: true }).click();
  const trigger = page.getByRole('button', { name: 'Adicionar Receita', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Nome da receita')).toBeEditable();
  await expect(dialog).toHaveJSProperty('open', true);
  await dialog.evaluate(element => {
    window.motionDialogExit = null;
    const observer = new MutationObserver(() => {
      if (element.dataset.present === 'false') {
        window.motionDialogExit = { inert: element.inert, open: element.open, connected: element.isConnected };
        observer.disconnect();
      }
    });
    observer.observe(element, { attributes: true, attributeFilter: ['data-present'] });
  });
  await dialog.getByRole('button', { name: 'Fechar formulário' }).click();
  await expect.poll(() => page.evaluate(() => window.motionDialogExit)).toEqual({ inert: true, open: true, connected: true });
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('remover um ingrediente preserva o valor e a identidade dos demais', async ({ page }) => {
  await enter(page);
  await navigation(page).getByRole('button', { name: 'Produtos', exact: true }).click();
  await page.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Adicionar Insumo' }).click();
  await dialog.getByLabel('Insumo 1', { exact: true }).selectOption('1');
  await dialog.getByLabel('Quantidade usada').fill('1');
  await dialog.getByRole('button', { name: 'Adicionar Insumo' }).click();
  await dialog.getByLabel('Insumo 2', { exact: true }).selectOption('2');
  const secondQuantity = dialog.getByLabel('Quantidade usada').nth(1);
  await secondQuantity.fill('0.25');
  const id = await secondQuantity.getAttribute('id');
  await dialog.locator('fieldset').first().evaluate(element => {
    window.motionIngredientExit = null;
    const observer = new MutationObserver(() => {
      if (element.inert) {
        window.motionIngredientExit = { disabled: element.disabled, validates: element.querySelector('select').willValidate };
        observer.disconnect();
      }
    });
    observer.observe(element, { attributes: true, attributeFilter: ['inert'] });
  });
  await dialog.getByRole('button', { name: 'Remover ingrediente 1', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.motionIngredientExit)).toEqual({ disabled: true, validates: false });
  await expect(dialog.getByLabel('Quantidade usada')).toHaveCount(1);
  await expect(dialog.getByLabel('Quantidade usada')).toHaveValue('0.25');
  await expect(dialog.getByLabel('Quantidade usada')).toHaveAttribute('id', id);
  await expect(dialog.getByLabel('Insumo 1', { exact: true })).toHaveValue('2');
});

test('vitrine e itens do pedido animam entrada e saída sem bloquear ações', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Novo Pedido', exact: true }).click();
  await page.getByRole('button', { name: 'Adicionar Outro Doce da Vitrine' }).click();
  const catalogPanel = page.locator('#order-catalog');
  await expect(catalogPanel).toBeVisible();
  await catalogPanel.getByRole('button', { name: '+ Adicionar', exact: true }).first().click();
  const item = page.locator('article').filter({ hasText: 'Cento de Brigadeiro Tradicional' });
  await expect(item).toBeVisible();
  await item.getByRole('button', { name: 'Diminuir quantidade' }).click();
  await expect(item).toHaveCount(0);
  await page.getByRole('button', { name: 'Fechar vitrine' }).click();
  await expect(catalogPanel).toHaveCount(0);
});

test('salvamento mostra progresso, preserva dados e confirma após a resposta', async ({ page }) => {
  let release;
  let requestBody;
  const responseGate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/entradas', async route => {
    requestBody = route.request().postDataJSON();
    await responseGate;
    await route.fulfill({ json: catalog });
  });
  await enter(page);
  await navigation(page).getByRole('button', { name: /^Insumos/ }).click();
  await page.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Quantidade recebida').fill('2');
  await dialog.getByRole('button', { name: 'Registrar Entrada', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Registrando…' })).toBeDisabled();
  expect(requestBody.quantidade).toBe(2);
  release();
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(page.locator('[data-sonner-toast]')).toContainText('Entrada registrada');
  await page.getByRole('button', { name: 'Fechar mensagem' }).click();
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
});

test('movimento reduzido mantém modal e switches sem deslocamento animado', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enter(page);
  await navigation(page).getByRole('button', { name: 'Produtos', exact: true }).click();
  await page.getByRole('button', { name: 'Adicionar Receita', exact: true }).click();
  const dialog = page.getByRole('dialog');
  expect(await dialog.evaluate(el => getComputedStyle(el).transform)).toBe('none');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await profile(page, isMobile);
  await page.getByRole('button', { name: 'Notificações & Alertas' }).click();
  const stock = page.getByRole('checkbox', { name: 'Estoque Crítico' });
  await stock.uncheck();
  await expect(stock).not.toBeChecked();
  const track = page.locator('.profile-switch-track').first();
  expect(await track.evaluate(el => getComputedStyle(el, '::after').transitionDuration)).toBe('0s');
});

test('teclado troca abas imediatamente e mantém foco e semântica', async ({ page, isMobile }) => {
  await enter(page);
  await profile(page, isMobile);
  const business = page.getByRole('button', { name: 'Dados da Confeitaria' });
  await business.focus();
  await page.keyboard.press('Enter');
  await expect(business).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Dados da Confeitaria' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Avatar & Identidade do Chef' })).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-motion-input', 'keyboard');
});

test('tooltip responde ao foco e a Escape com entrada e saída', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover é verificado com ponteiro preciso no desktop.');
  await enter(page);
  const bell = page.getByRole('button', { name: 'Ver alertas de estoque' });
  await bell.hover();
  await expect(page.getByRole('tooltip')).toContainText('reposição');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  // Escape suppresses the current hover until the pointer leaves the trigger.
  await page.mouse.move(0, 0);
  await page.getByRole('button', { name: 'Editar perfil local' }).focus();
  await page.keyboard.press('Tab');
  await expect(bell).toBeFocused();
  await expect(page.getByRole('tooltip')).toBeVisible();
});

test('dropdown de status mantém seleção, saída e navegação por teclado', async ({ page }) => {
  await page.route('**/api/pedidos/101/status', route => route.fulfill({
    json: { ...catalog, pedidos: catalog.pedidos.map(order => order.id === 101 ? { ...order, status: 'pronto' } : order) },
  }));
  await enter(page);
  await navigation(page).getByRole('button', { name: /^Pedidos/ }).click();
  const select = page.getByRole('combobox', { name: 'Status do pedido #101' });
  await select.click();
  await expect(page.getByRole('option', { name: 'Pendente', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('option', { name: 'Pronto', exact: true }).click();
  await expect(select).toContainText('Pronto');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  expect(await page.locator('.motion-select-popup').evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(select).toBeFocused();
});
