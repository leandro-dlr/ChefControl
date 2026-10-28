export function applyStockEntry(insumos, entry) {
  const quantity = Number(entry.quantidade);
  const cost = Number(entry.custo);
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Informe uma quantidade maior que zero.');
  if (!Number.isFinite(cost) || cost < 0) throw new Error('Informe um custo unitário válido.');
  if (entry.insumoId === 'novo') {
    const name = entry.nome.trim();
    const alert = Number(entry.alertaBaixo);
    if (!name) throw new Error('Informe o nome do novo insumo.');
    if (!Number.isFinite(alert) || alert < 0) throw new Error('Informe um alerta mínimo válido.');
    if (insumos.some(i => i.nome.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) throw new Error('Esse insumo já existe. Selecione-o na lista.');
    return [...insumos, { id: Math.max(0, ...insumos.map(i => i.id)) + 1, nome: name, quantidade: quantity, alertaBaixo: alert, custo: cost }];
  }
  if (!insumos.some(i => i.id === Number(entry.insumoId))) throw new Error('Selecione um insumo.');
  return insumos.map(i => i.id === Number(entry.insumoId) ? { ...i, quantidade: Math.round((i.quantidade + quantity) * 1e6) / 1e6, custo: cost } : i);
}

export function recipeCost(ingredients, insumos) {
  return Math.round(ingredients.reduce((sum, ingredient) => {
    const insumo = insumos.find(i => i.id === Number(ingredient.insumoId));
    if (!insumo || !Number.isFinite(Number(ingredient.quantidade)) || Number(ingredient.quantidade) <= 0) throw new Error('Selecione os insumos e informe quantidades maiores que zero.');
    return sum + insumo.custo * Number(ingredient.quantidade);
  }, 0) * 100) / 100;
}

export function prepareRecipe(form, insumos) {
  const nome = form.nome.trim();
  const precoVenda = Number(form.precoVenda);
  if (!nome) throw new Error('Informe o nome da receita.');
  if (!Number.isFinite(precoVenda) || precoVenda <= 0) throw new Error('Informe um preço de venda maior que zero.');
  const ingredientes = form.ingredientes.map(i => ({ insumoId: Number(i.insumoId), quantidade: Number(i.quantidade) }));
  if (ingredientes.length === 0) throw new Error('Adicione pelo menos um ingrediente para controlar o estoque.');
  const custoCalculado = recipeCost(ingredientes, insumos);
  if (!Number.isFinite(custoCalculado) || custoCalculado < 0) throw new Error('Informe um custo válido.');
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
      const quantity = stockUnits(ingredient.quantidade);
      if (!Number.isSafeInteger(quantity) || quantity <= 0 || !insumos.some(i => i.id === id)) {
        errors.push(`Revise os insumos da receita “${product.nome}”.`);
        continue;
      }
      needed.set(id, (needed.get(id) ?? 0) + quantity * item.quantidade);
    }
  }
  const requirements = [...needed].map(([id, units]) => {
    const item = insumos.find(i => i.id === id);
    return { insumoId: id, nome: item.nome, necessario: units / 1e6, disponivel: item.quantidade, falta: Math.max(0, units - stockUnits(item.quantidade)) / 1e6 };
  });
  const shortages = requirements.filter(i => i.falta > 0);
  return { requirements, shortages, errors: [...new Set(errors)], canSave: items.length > 0 && errors.length === 0 && shortages.length === 0 };
}

export function consumeOrderStock(items, produtos, insumos) {
  const check = checkOrderStock(items, produtos, insumos);
  if (check.errors.length) throw new Error(check.errors.join(' '));
  if (check.shortages.length) throw new Error(`Falta de insumos: ${check.shortages.map(i => `${i.nome} — faltam ${i.falta.toLocaleString('pt-BR', { maximumFractionDigits: 6 })}`).join('; ')}.`);
  if (!check.canSave) throw new Error('Adicione pelo menos um produto ao pedido.');
  return {
    insumos: insumos.map(i => {
      const needed = check.requirements.find(r => r.insumoId === i.id);
      return needed ? { ...i, quantidade: (stockUnits(i.quantidade) - stockUnits(needed.necessario)) / 1e6 } : i;
    }),
    consumidos: check.requirements.map(i => ({ insumoId: i.insumoId, nome: i.nome, quantidade: i.necessario }))
  };
}

