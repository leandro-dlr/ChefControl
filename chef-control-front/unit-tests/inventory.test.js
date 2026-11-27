import test from 'node:test';
import assert from 'node:assert/strict';
import { recipeCost, prepareRecipe, checkOrderStock, consumeOrderStock } from '../src/utils/inventory.js';
import { convertQuantity, stockEntryDetails } from '../src/utils/units.js';
import { DEFAULT_MARKUP_PERCENT, parseMarkupPercent, suggestedPrice } from '../src/utils/pricing.js';
import { PROFILE_KEY, emptyProfile, loadProfile, saveProfile } from '../src/utils/profile.js';

const flour = { id: 1, nome: 'Farinha', unidade: 'g', quantidade: 100, quantidadeEmbalagem: 100, precoEmbalagem: 10, custo: 0.1 };
const ingredient = (quantidade, unidade = 'g', insumoId = 1) => ({ insumoId, quantidade, unidade });

test('30 g de uma embalagem de 100 g por R$ 10 custam R$ 3', () => {
  assert.equal(recipeCost([ingredient(30)], [flour]), 3);
});
test('30 g de um pacote de 1 kg por R$ 8 custam R$ 0,24', () => {
  const item = { ...flour, unidade: 'kg', quantidade: 1, quantidadeEmbalagem: 1, precoEmbalagem: 8 };
  assert.equal(recipeCost([ingredient(30)], [item]), 0.24);
  const recipe = prepareRecipe({ nome: 'Bolo', precoVenda: '20', ingredientes: [ingredient(30)], preparo: '' }, [item]);
  assert.deepEqual(recipe.ingredientes, [ingredient(0.03, 'kg')]);
});
test('cálculo soma massa, volume e unidades sem misturar dimensões', () => {
  const milk = { id: 2, unidade: 'l', quantidadeEmbalagem: 1, precoEmbalagem: 5 };
  const eggs = { id: 3, unidade: 'un', quantidadeEmbalagem: 12, precoEmbalagem: 12 };
  assert.equal(recipeCost([ingredient(30), ingredient(30, 'ml', 2), ingredient(2, 'un', 3)], [flour, milk, eggs]), 5.15);
  assert.throws(() => recipeCost([ingredient(30, 'ml')], [flour]), /compatível/);
});
test('arredonda o total monetário uma vez, com metade para cima', () => {
  const item = { ...flour, quantidadeEmbalagem: 2, precoEmbalagem: 0.01 };
  assert.equal(recipeCost([ingredient(1)], [item]), 0.01);
  assert.equal(recipeCost([ingredient(1), ingredient(1)], [item]), 0.01);
  assert.equal(recipeCost([ingredient(1)], [{ ...flour, quantidadeEmbalagem: 1, precoEmbalagem: 1.005 }]), 1.01);
  assert.equal(recipeCost([ingredient(1.5)], [{ ...flour, quantidadeEmbalagem: 3, precoEmbalagem: 0.01 }]), 0.01);
  assert.equal(recipeCost([ingredient(0.5), ingredient(1)], [{ ...flour, quantidadeEmbalagem: 3, precoEmbalagem: 0.01 }]), 0.01);
});
test('não arredonda o custo unitário antes de calcular a porção', () => {
  assert.equal(recipeCost([ingredient(1000000)], [{ ...flour, quantidadeEmbalagem: 2000000, precoEmbalagem: 1, custo: 0 }]), 0.5);
});
test('dois bolos de 30 g consomem 60 g, restando 40 g', () => {
  const products = [{ id: 1, ingredientes: [ingredient(30)] }];
  const result = consumeOrderStock([{ id: 1, quantidade: 2 }], products, [flour]);
  assert.equal(result.insumos[0].quantidade, 40);
  assert.deepEqual(result.consumidos, [{ insumoId: 1, nome: 'Farinha', quantidade: 60, unidade: 'g' }]);
  assert.equal(flour.quantidade, 100);
});
test('a verificação de estoque converte gramas para kg', () => {
  const products = [{ id: 1, ingredientes: [ingredient(30)] }];
  const result = consumeOrderStock([{ id: 1, quantidade: 2 }], products, [{ ...flour, unidade: 'kg', quantidade: 1 }]);
  assert.equal(result.insumos[0].quantidade, 0.94);
});
test('soma ingredientes repetidos e identifica a falta na unidade certa', () => {
  const products = [{ id: 1, ingredientes: [ingredient(15), ingredient(15)] }];
  const result = checkOrderStock([{ id: 1, quantidade: 4 }], products, [flour]);
  assert.equal(result.canSave, false);
  assert.equal(result.shortages[0].falta, 20);
  assert.equal(result.shortages[0].unidade, 'g');
  assert.throws(() => consumeOrderStock([{ id: 1, quantidade: 4 }], products, [flour]), /faltam 20 g/);
});
test('entrada recebe embalagens e gera a quantidade física total', () => {
  const result = stockEntryDetails({ quantidade: '2', quantidadeEmbalagem: '100', precoEmbalagem: '10', unidade: 'g', alertaBaixo: '30', nome: 'Farinha' });
  assert.equal(result.payload.quantidade, 200);
  assert.equal(result.payload.quantidadeEmbalagem, 100);
  assert.equal(result.total, 20);
});
test('trocar g por kg preserva a quantidade física existente', () => {
  const result = stockEntryDetails({ quantidade: '1', quantidadeEmbalagem: '1', precoEmbalagem: '10', unidade: 'kg', alertaBaixo: '0' }, { ...flour, quantidade: 1000 });
  assert.equal(result.before, 1);
  assert.equal(result.after, 2);
  assert.equal(convertQuantity(30, 'g', 'kg'), 0.03);
});
test('estoque antigo exige declarar se as quantidades eram embalagens ou medidas', () => {
  const item = { ...flour, unidade: 'un', quantidade: 2 };
  const form = { quantidade: '1', quantidadeEmbalagem: '100', precoEmbalagem: '10', unidade: 'g', alertaBaixo: '0' };
  assert.throws(() => stockEntryDetails(form, item), /representam/);
  assert.equal(stockEntryDetails({ ...form, conversaoEstoque: 'embalagens' }, item).after, 300);
  assert.equal(stockEntryDetails({ ...form, conversaoEstoque: 'medida' }, item).after, 102);
});
test('rejeita quantidade zero, pacote vazio, frações de embalagem e conversão incompatível', () => {
  assert.throws(() => recipeCost([ingredient(0)], [flour]), /maiores que zero/);
  assert.throws(() => convertQuantity(1, 'g', 'ml'), /compatível/);
  const form = { quantidade: '1', quantidadeEmbalagem: '0', precoEmbalagem: '10', unidade: 'g' };
  assert.throws(() => stockEntryDetails(form), /conteúdo/);
  assert.throws(() => stockEntryDetails({ ...form, quantidade: '1.5', quantidadeEmbalagem: '100' }), /número de embalagens/);
});

test('preço sugerido aplica ganho sobre o custo, com ganho zero e acima de 100%', () => {
  assert.equal(suggestedPrice(10, 50), 15);
  assert.equal(suggestedPrice(10, 0), 10);
  assert.equal(suggestedPrice(10, 150), 25);
  assert.equal(suggestedPrice(10, '12.5'), 11.25);
  assert.equal(suggestedPrice(0, 50), 0);
});

test('sugestão arredonda centavos com metade para cima, sem erro binário', () => {
  assert.equal(suggestedPrice(0.07, 50), 0.11);
  assert.equal(suggestedPrice(3, 75.5), 5.27);
  assert.equal(suggestedPrice(1.005, 0), 1.01);
});

test('sugestão indisponível para custo ou porcentagem inválidos', () => {
  for (const cost of [null, undefined, NaN, Infinity, -1]) assert.equal(suggestedPrice(cost, 50), null);
  for (const gain of ['', ' ', null, NaN, Infinity, -1, 10001, 0.001]) {
    assert.throws(() => parseMarkupPercent(gain), /ganho/);
    assert.equal(suggestedPrice(10, gain), null);
  }
});

test('perfil antigo e porcentagem corrompida preservam os dados e usam o padrão', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let data;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => data } });
  try {
    for (const markupPercent of [undefined, -1, 'inválido', null]) {
      data = JSON.stringify({ name: 'Ana Souza', business: 'Doces da Ana', markupPercent });
      assert.equal(loadProfile().markupPercent, DEFAULT_MARKUP_PERCENT);
      assert.equal(loadProfile().business, 'Doces da Ana');
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('salvar perfil persiste porcentagem numérica e rejeita valor inválido sem sobrescrever', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let data;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === PROFILE_KEY ? data : null,
    setItem: (key, value) => { assert.equal(key, PROFILE_KEY); data = value; },
  } });
  try {
    const profile = { ...emptyProfile(), name: 'Ana Souza', markupPercent: '75.5' };
    assert.equal(saveProfile(profile).markupPercent, 75.5);
    assert.equal(loadProfile().markupPercent, 75.5);
    assert.throws(() => saveProfile({ ...profile, markupPercent: '' }), /ganho/);
    assert.equal(loadProfile().markupPercent, 75.5);
    assert.equal(saveProfile({ ...profile, markupPercent: 0 }).markupPercent, 0);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});
