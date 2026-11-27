import { ingredientQuantity, stockUnit } from './units.js';
import { portionFraction, totalCost } from './recipeCost.js';

function exactIngredientCost(ingredient, insumos) {
  const item = insumos.find(i => i.id === Number(ingredient.insumoId));
  const used = ingredientQuantity(ingredient, item);
  return portionFraction(item, used);
}

export function ingredientCost(ingredient, insumos) {
  const [numerator, denominator] = exactIngredientCost(ingredient, insumos);
  return Number(numerator) / Number(denominator);
}

export function recipeCost(ingredients, insumos) {
  return totalCost(ingredients.map(ingredient => exactIngredientCost(ingredient, insumos)));
}

export function prepareRecipe(form, insumos) {
  const nome = form.nome.trim();
  const precoVenda = Number(form.precoVenda);
  if (!nome) throw new Error('Informe o nome da receita.');
  if (!Number.isFinite(precoVenda) || precoVenda <= 0) throw new Error('Informe um preço de venda maior que zero.');
  const ingredientes = form.ingredientes.map(ingredient => {
    const item = insumos.find(i => i.id === Number(ingredient.insumoId));
    return { insumoId: Number(ingredient.insumoId), quantidade: ingredientQuantity(ingredient, item), unidade: stockUnit(item) };
  });
  if (!ingredientes.length) throw new Error('Adicione pelo menos um ingrediente para controlar o estoque.');
  const custoCalculado = recipeCost(ingredientes, insumos);
  return { nome, precoVenda, custoCalculado, ingredientes, modoCusto: 'insumos', preparo: form.preparo.trim() };
}

const stockUnits = value => Math.round(Number(value) * 1e6);

export function checkOrderStock(items, produtos, insumos) {
  const needed = new Map();
  const errors = [];
  for (const item of items) {
    const product = produtos.find(p => p.id === Number(item.id));
    if (!product || !Number.isSafeInteger(item.quantidade) || item.quantidade <= 0) {
      errors.push('Selecione um produto válido e uma quantidade inteira maior que zero.');
      continue;
    }
    if (!product.ingredientes?.length) {
      errors.push(`Cadastre os insumos da receita “${product.nome}” em Produtos → Editar Receita.`);
      continue;
    }
    for (const ingredient of product.ingredientes) {
      const id = Number(ingredient.insumoId);
      try {
        const stock = insumos.find(i => i.id === id);
        const used = stockUnits(ingredientQuantity(ingredient, stock));
        const total = (needed.get(id) ?? 0) + used * item.quantidade;
        if (!Number.isSafeInteger(total) || total <= 0) throw new Error('Quantidade inválida.');
        needed.set(id, total);
      } catch {
        errors.push(`Revise as quantidades e unidades da receita “${product.nome}”.`);
      }
    }
  }
  const requirements = [...needed].map(([id, units]) => {
    const item = insumos.find(i => i.id === id);
    return { insumoId: id, nome: item.nome, unidade: stockUnit(item), necessario: units / 1e6, disponivel: item.quantidade, falta: Math.max(0, units - stockUnits(item.quantidade)) / 1e6 };
  });
  const shortages = requirements.filter(i => i.falta > 0);
  return { requirements, shortages, errors: [...new Set(errors)], canSave: items.length > 0 && errors.length === 0 && shortages.length === 0 };
}

export function consumeOrderStock(items, produtos, insumos) {
  const check = checkOrderStock(items, produtos, insumos);
  if (check.errors.length) throw new Error(check.errors.join(' '));
  if (check.shortages.length) throw new Error(`Falta de insumos: ${check.shortages.map(i => `${i.nome} — faltam ${i.falta.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} ${i.unidade}`).join('; ')}.`);
  if (!check.canSave) throw new Error('Adicione pelo menos um produto ao pedido.');
  return {
    insumos: insumos.map(i => {
      const needed = check.requirements.find(r => r.insumoId === i.id);
      return needed ? { ...i, quantidade: (stockUnits(i.quantidade) - stockUnits(needed.necessario)) / 1e6 } : i;
    }),
    consumidos: check.requirements.map(i => ({ insumoId: i.insumoId, nome: i.nome, quantidade: i.necessario, unidade: i.unidade })),
  };
}
