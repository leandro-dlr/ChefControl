import { useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils/helpers';
import { ingredientCost, prepareRecipe, recipeCost } from '../utils/inventory';
import { compatibleUnits, convertQuantity, formatQuantity, recipeUnit, stockUnit, unitCost, formatUnitCost } from '../utils/units';
import { DEFAULT_MARKUP_PERCENT, MAX_SALE_PRICE, formatMarkup, suggestedPrice } from '../utils/pricing';
import { MotionItem, Reveal } from './ui/Motion';
import DecimalInput from './ui/DecimalInput';

const fieldClass = 'w-full border-2 border-ink rounded-xl bg-white p-3 text-sm';

function restoreIngredient(ingredient, insumos) {
  const item = insumos.find(i => i.id === ingredient.insumoId);
  const unit = recipeUnit(item);
  return { ...ingredient, _key: crypto.randomUUID(), unidade: unit,
    quantidade: String(convertQuantity(ingredient.quantidade, ingredient.unidade || stockUnit(item), unit)) };
}

export default function ReceitaForm({ produto, insumos, markupPercent = DEFAULT_MARKUP_PERCENT, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({ nome: produto?.nome ?? '', precoVenda: produto ? String(produto.precoVenda) : '',
    ingredientes: produto?.ingredientes?.map(i => restoreIngredient(i, insumos)) ?? [], preparo: produto?.preparo ?? '' }));
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [lossAccepted, setLossAccepted] = useState(false);
  const submitting = useRef(false);
  const update = (key, value) => { setForm(prev => ({ ...prev, [key]: value })); setError(''); setLossAccepted(false); };
  const updateIngredient = (index, patch) => update('ingredientes', form.ingredientes.map((item, i) => i === index ? { ...item, ...patch } : item));
  const selectIngredient = (index, id) => {
    const item = insumos.find(i => i.id === Number(id));
    const previous = form.ingredientes[index];
    const compatible = previous.insumoId && compatibleUnits(stockUnit(item)).some(u => u.value === previous.unidade);
    updateIngredient(index, { insumoId: id, unidade: compatible ? previous.unidade : recipeUnit(item), quantidade: compatible ? previous.quantidade : '' });
  };
  const selectUnit = (index, unit) => {
    const ingredient = form.ingredientes[index];
    try { updateIngredient(index, { unidade: unit, quantidade: ingredient.quantidade === '' ? '' : String(convertQuantity(ingredient.quantidade, ingredient.unidade, unit)) }); }
    catch (error) { setError(error.message); }
  };
  let cost = null;
  try { if (form.ingredientes.length) cost = recipeCost(form.ingredientes, insumos); } catch { /* Incomplete rows have no cost preview. */ }
  const price = Number(form.precoVenda) || 0;
  const suggestion = suggestedPrice(cost, markupPercent);
  const canUseSuggestion = suggestion !== null && suggestion > 0 && suggestion <= MAX_SALE_PRICE;
  const hasPrice = Number.isFinite(price) && price > 0;
  const isLoss = cost !== null && hasPrice && price < cost;
  const submit = async event => {
    event.preventDefault();
    if (submitting.current) return;
    if (isLoss && !lossAccepted) { setLossAccepted(true); return; }
    submitting.current = true; setPending(true);
    try { await onSave(prepareRecipe(form, insumos)); }
    catch (error) { setError(error.message); }
    finally { submitting.current = false; setPending(false); }
  };

  return <form aria-busy={pending} onSubmit={submit} className="space-y-5">
    <div><label htmlFor="recipe-name" className="block font-bold text-sm mb-2">Nome da receita / produto *</label><input id="recipe-name" required maxLength={120} placeholder="Ex.: Bolo de chocolate" value={form.nome} onChange={e => update('nome', e.target.value)} className={fieldClass} /></div>
    <section className="space-y-3">
      <h3 className="text-sm font-bold">Ingredientes de uma receita vendida</h3>
      <p className="text-xs text-ink/70">Informe a quantidade real da receita, como 30 g de farinha. O sistema converte g/kg e ml/l e calcula o custo proporcional à embalagem.</p>
      <AnimatePresence initial={false}>{form.ingredientes.map((ingredient, index) => {
        const item = insumos.find(i => i.id === Number(ingredient.insumoId));
        let portionCost = null;
        try { portionCost = ingredientCost(ingredient, insumos); } catch { /* Wait for a valid ingredient and amount. */ }
        return <MotionItem as="fieldset" layout key={ingredient._key} className="border-2 border-ink rounded-xl p-3 space-y-3">
          <div><label htmlFor={`recipe-ingredient-${ingredient._key}`} className="text-xs font-bold block mb-1">Insumo {index + 1}</label><select id={`recipe-ingredient-${ingredient._key}`} required value={ingredient.insumoId} onChange={e => selectIngredient(index, e.target.value)} className={fieldClass}><option value="">Selecione...</option>{insumos.map(i => <option key={i.id} value={i.id}>{i.nome} — {formatUnitCost(unitCost(i))}/{stockUnit(i)}</option>)}</select></div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-28"><label htmlFor={`recipe-quantity-${ingredient._key}`} className="text-xs font-bold block mb-1">Quantidade usada *</label><DecimalInput id={`recipe-quantity-${ingredient._key}`} required min="0.000001" max="1000000" decimals={6} placeholder="Ex.: 30" value={ingredient.quantidade} onValueChange={value => updateIngredient(index, { quantidade: value })} className={fieldClass} /></div>
            <div className="w-28"><label htmlFor={`recipe-unit-${ingredient._key}`} className="text-xs font-bold block mb-1">Unidade</label><select id={`recipe-unit-${ingredient._key}`} value={ingredient.unidade} onChange={e => selectUnit(index, e.target.value)} className={fieldClass}>{compatibleUnits(stockUnit(item)).map(unit => <option key={unit.value} value={unit.value}>{unit.value}</option>)}</select></div>
            <button type="button" aria-label={`Remover ingrediente ${index + 1}`} onClick={() => update('ingredientes', form.ingredientes.filter((_, i) => i !== index))} className="border-2 border-ink rounded-xl p-3 bg-white text-sm">Remover</button>
          </div>
          {item && <div className="rounded-xl bg-surface p-3 text-xs text-ink/70 space-y-1">
            <p>Embalagem: {formatQuantity(item.quantidadeEmbalagem ?? 1, stockUnit(item))} por {formatCurrency(item.precoEmbalagem ?? item.custo)}.</p>
            <p className="font-bold text-ink">Custo desta porção: {portionCost === null ? 'Informe a quantidade usada.' : formatUnitCost(portionCost)}</p>
          </div>}
        </MotionItem>;
      })}</AnimatePresence>
      <button type="button" disabled={!insumos.length} onClick={() => update('ingredientes', [...form.ingredientes, { _key: crypto.randomUUID(), insumoId: '', quantidade: '', unidade: 'un' }])} className="pop-button rounded-xl bg-banana px-4 py-2 text-sm">+ Adicionar Insumo</button>
      {!insumos.length && <p className="text-sm">Cadastre um insumo em Registrar Entrada primeiro.</p>}
    </section>
    <div><label htmlFor="recipe-method" className="block font-bold text-sm mb-2">Modo de preparo e observações</label><textarea id="recipe-method" rows={4} maxLength={5000} value={form.preparo} onChange={e => update('preparo', e.target.value)} placeholder="Descreva as etapas da receita..." className={fieldClass} /></div>
    <section aria-label="Resumo de precificação" className="bg-surface border-2 border-ink rounded-xl p-4 space-y-3 text-sm">
      <div className="flex flex-wrap gap-x-6 gap-y-2"><p>Custo: <strong>{cost === null ? '—' : formatCurrency(cost)}</strong></p><p>Lucro: <strong>{cost === null || !hasPrice ? '—' : formatCurrency(price - cost)}</strong></p><p>Margem: <strong>{cost === null || !hasPrice ? '—' : `${((price - cost) / price * 100).toFixed(1).replace('.', ',')}%`}</strong></p></div>
      <div className="border-t border-ink/20 pt-3 flex flex-wrap justify-between gap-2"><p>Preço sugerido: <strong>{suggestion === null ? '—' : formatCurrency(suggestion)}</strong></p><span className="text-xs text-ink/70">{formatMarkup(markupPercent)}% de ganho sobre o custo</span></div>
      <p id="recipe-suggestion-help" className="text-xs text-ink/65">{cost === null ? 'Adicione os ingredientes e suas quantidades para calcular a sugestão.' : 'Sugestão calculada com a porcentagem salva em Perfil > Precificação. O custo considera somente os ingredientes usados na receita.'}</p>
    </section>
    <div className="space-y-2">
      <label htmlFor="recipe-price" className="block font-bold text-sm">Preço de venda da receita (R$) *</label>
      <div className="flex flex-wrap items-center gap-3"><DecimalInput id="recipe-price" aria-describedby="recipe-suggestion-help" required min="0.01" max={MAX_SALE_PRICE} value={form.precoVenda} onValueChange={value => update('precoVenda', value)} className={`${fieldClass} flex-1 min-w-36`} /><button type="button" disabled={!canUseSuggestion} onClick={() => update('precoVenda', suggestion.toFixed(2))} className="pop-button rounded-xl bg-white px-4 py-3 text-xs">Usar preço sugerido</button></div>
      <p className="text-xs text-ink/65">Use a sugestão ou informe o valor pelo qual deseja vender a receita.</p>
    </div>
    <Reveal open={isLoss} as="p" role="status" className="text-red-800 bg-red-50 p-3 rounded-xl text-sm font-bold">{isLoss ? `Prejuízo: o preço de venda está ${formatCurrency(cost - price)} abaixo do custo.` : ''}{isLoss && lossAccepted ? ' Clique novamente para salvar mesmo assim.' : ''}</Reveal>
    <Reveal open={!!error} as="p" role="alert" className="text-red-800 bg-red-50 p-3 rounded-xl text-sm">{error}</Reveal>
    <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onCancel} className="pop-button rounded-xl bg-white px-4 py-2.5">Cancelar</button><button type="submit" disabled={pending} className="pop-button rounded-xl bg-banana px-4 py-2.5">{pending ? 'Salvando…' : isLoss && lossAccepted ? 'Salvar com prejuízo' : produto ? 'Salvar Alterações' : 'Adicionar Receita'}</button></div>
  </form>;
}
