export const measurementUnits = [
  { value: 'g', label: 'Gramas (g)', family: 'mass', factor: 1 },
  { value: 'kg', label: 'Quilogramas (kg)', family: 'mass', factor: 1000 },
  { value: 'ml', label: 'Mililitros (ml)', family: 'volume', factor: 1 },
  { value: 'l', label: 'Litros (l)', family: 'volume', factor: 1000 },
  { value: 'un', label: 'Unidades (un)', family: 'count', factor: 1 },
];
const definition = unit => measurementUnits.find(item => item.value === unit);
export const stockUnit = item => item?.unidade || 'un';
export const recipeUnit = item => ({ kg: 'g', l: 'ml' })[stockUnit(item)] || stockUnit(item);
export const compatibleUnits = unit => measurementUnits.filter(item => item.family === definition(unit)?.family);

export function roundQuantity(value) {
  const scaled = Number(value) * 1e6;
  if (!Number.isFinite(scaled) || Math.abs(scaled) > Number.MAX_SAFE_INTEGER) throw new Error('A quantidade informada é muito alta.');
  return Math.round(scaled) / 1e6;
}

export function convertQuantity(value, from, to) {
  const source = definition(from);
  const target = definition(to);
  if (!source || !target || source.family !== target.family) throw new Error('Escolha uma unidade compatível com a medida do insumo.');
  const quantity = Number(value);
  if (!Number.isFinite(quantity) || quantity < 0) throw new Error('Informe uma quantidade válida.');
  return roundQuantity(quantity * source.factor / target.factor);
}

export function ingredientQuantity(ingredient, item) {
  if (!item || !Number.isFinite(Number(ingredient.quantidade)) || Number(ingredient.quantidade) <= 0) throw new Error('Selecione os insumos e informe quantidades maiores que zero.');
  const quantity = convertQuantity(ingredient.quantidade, ingredient.unidade || stockUnit(item), stockUnit(item));
  if (quantity <= 0) throw new Error('A quantidade usada é menor que a precisão do estoque.');
  return quantity;
}

export function unitCost(item) {
  return item.quantidadeEmbalagem > 0 && item.precoEmbalagem !== undefined
    ? Number(item.precoEmbalagem) / Number(item.quantidadeEmbalagem)
    : Number(item.custo);
}

export const formatQuantity = (value, unit) => `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 6 })} ${unit}`;
export const formatUnitCost = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 8 }).format(value);

export function stockEntryDetails(form, selected) {
  const count = Number(form.quantidade);
  const size = Number(form.quantidadeEmbalagem);
  const price = Number(form.precoEmbalagem);
  if (!Number.isSafeInteger(count) || count <= 0) throw new Error('Informe o número de embalagens recebidas.');
  if (!Number.isFinite(size) || size <= 0 || roundQuantity(size) <= 0) throw new Error('Informe o conteúdo de cada embalagem.');
  if (form.precoEmbalagem === '' || !Number.isFinite(price) || price < 0) throw new Error('Informe um preço válido para a embalagem.');
  const unit = form.unidade;
  if (!definition(unit)) throw new Error('Escolha a unidade de medida do insumo.');
  let factor = 1;
  if (selected && stockUnit(selected) !== unit) {
    if (stockUnit(selected) === 'un') {
      if (!['medida', 'embalagens'].includes(form.conversaoEstoque)) throw new Error('Informe o que representam as quantidades já cadastradas.');
      factor = form.conversaoEstoque === 'embalagens' ? size : 1;
    } else factor = convertQuantity(1, stockUnit(selected), unit);
  }
  const quantity = roundQuantity(count * size);
  if (quantity > 1e9) throw new Error('A entrada não pode superar 1 bilhão na unidade do estoque.');
  const before = roundQuantity((selected?.quantidade ?? 0) * factor);
  return {
    before, after: roundQuantity(before + quantity), total: count * price,
    payload: {
      insumoId: selected ? selected.id : 'novo', nome: form.nome,
      quantidade: quantity, unidade: unit,
      quantidadeEmbalagem: roundQuantity(size), precoEmbalagem: price,
      alertaBaixo: Number(form.alertaBaixo) || 0,
      ...(selected && stockUnit(selected) !== unit ? { conversaoEstoque: form.conversaoEstoque || undefined } : {}),
    },
  };
}
