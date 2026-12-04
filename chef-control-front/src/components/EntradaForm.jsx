import BoxIcon from './ui/BoxIcon';
import { useRef, useState } from 'react';
import { formatCurrency } from '../utils/helpers';
import { compatibleUnits, convertQuantity, formatQuantity, formatUnitCost, measurementUnits, stockEntryDetails, stockUnit } from '../utils/units';
import { Reveal } from './ui/Motion';
import DecimalInput from './ui/DecimalInput';

const fieldClass = 'w-full border-2 border-ink rounded-xl bg-white p-3 text-sm';
const packageFields = item => ({
  unidade: item ? stockUnit(item) : 'g',
  quantidadeEmbalagem: item ? String(item.quantidadeEmbalagem ?? 1) : '',
  precoEmbalagem: item ? String(item.precoEmbalagem ?? item.custo) : '',
  conversaoEstoque: '',
});

export default function EntradaForm({ insumos, selectedId, onSave, onCancel }) {
  const initial = insumos.find(i => i.id === selectedId) ?? insumos[0];
  const [form, setForm] = useState(() => ({ insumoId: initial ? String(initial.id) : 'novo', quantidade: '', nome: '', alertaBaixo: '0', ...packageFields(initial) }));
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const selected = insumos.find(i => i.id === Number(form.insumoId));
  const legacyUnitChange = selected && stockUnit(selected) === 'un' && form.unidade !== 'un';
  const units = !selected || stockUnit(selected) === 'un' ? measurementUnits : compatibleUnits(stockUnit(selected));
  const update = (key, value) => { setForm(prev => ({ ...prev, [key]: value })); setError(''); };
  const changeUnit = unit => {
    const compatible = compatibleUnits(form.unidade).some(item => item.value === unit);
    try {
      const size = compatible && form.quantidadeEmbalagem !== '' ? String(convertQuantity(form.quantidadeEmbalagem, form.unidade, unit)) : '';
      const alert = compatible ? String(convertQuantity(form.alertaBaixo, form.unidade, unit)) : form.alertaBaixo;
      setForm(previous => ({ ...previous, unidade: unit, conversaoEstoque: '', quantidadeEmbalagem: size, alertaBaixo: alert }));
      setError('');
    } catch (error) { setError(error.message); }
  };
  let preview = null;
  try { preview = stockEntryDetails(form, selected); } catch { /* Wait for complete package details. */ }
  const submit = async event => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setPending(true);
    try { await onSave(stockEntryDetails(form, selected).payload); }
    catch (error) { setError(error.message); }
    finally { submitting.current = false; setPending(false); }
  };

  return <form aria-busy={pending} onSubmit={submit} className="space-y-5">
    <div><label htmlFor="entry-item" className="block text-sm font-bold mb-2">Ingrediente / Material</label><select id="entry-item" value={form.insumoId} onChange={event => {
      const item = insumos.find(i => i.id === Number(event.target.value));
      setForm(previous => ({ ...previous, insumoId: event.target.value, ...packageFields(item) })); setError('');
    }} className={fieldClass}>{insumos.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}<option value="novo">+ Cadastrar novo insumo</option></select></div>
    <Reveal as="fieldset" open={form.insumoId === 'novo'} className="grid sm:grid-cols-2 gap-4">
      <div><label htmlFor="entry-name" className="block text-sm font-bold mb-2">Nome do insumo *</label><input id="entry-name" required maxLength={120} placeholder="Ex.: Farinha de trigo" value={form.nome} onChange={e => update('nome', e.target.value)} className={fieldClass} /></div>
      <div><label htmlFor="entry-alert" className="block text-sm font-bold mb-2">Alerta mínimo ({form.unidade}) *</label><DecimalInput id="entry-alert" required min="0" decimals={6} value={form.alertaBaixo} onValueChange={value => update('alertaBaixo', value)} className={fieldClass} /></div>
    </Reveal>
    <section className="space-y-4 rounded-xl border-2 border-ink bg-surface p-4">
      <div><h3 className="font-bold text-sm">Dados de cada embalagem</h3><p className="text-xs text-ink/70 mt-1">Exemplo: pacote com 100 g de farinha, comprado por R$ 10,00. Na receita, 30 g custarão R$ 3,00.</p></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="entry-package-size" className="block text-sm font-bold mb-2">Conteúdo por embalagem *</label><DecimalInput id="entry-package-size" required min="0.000001" max="1000000000" decimals={6} placeholder="Ex.: 100" value={form.quantidadeEmbalagem} onValueChange={value => update('quantidadeEmbalagem', value)} className={fieldClass} /></div>
        <div><label htmlFor="entry-unit" className="block text-sm font-bold mb-2">Unidade de medida</label><select id="entry-unit" value={form.unidade} onChange={e => changeUnit(e.target.value)} className={fieldClass}>{units.map(unit => <option key={unit.value} value={unit.value}>{unit.label}</option>)}</select></div>
        <div><label htmlFor="entry-price" className="block text-sm font-bold mb-2">Preço por embalagem (R$) *</label><DecimalInput id="entry-price" required min="0" max="1000000" placeholder="Ex.: 10,50" value={form.precoEmbalagem} onValueChange={value => update('precoEmbalagem', value)} className={fieldClass} /></div>
        <div><label htmlFor="entry-quantity" className="block text-sm font-bold mb-2">Quantidade recebida (embalagens) *</label><DecimalInput id="entry-quantity" required min="1" max="1000000" decimals={0} value={form.quantidade} onValueChange={value => update('quantidade', value)} className={fieldClass} /></div>
      </div>
    </section>
    <Reveal as="fieldset" open={!!legacyUnitChange} className="space-y-3 rounded-xl border-2 border-ink bg-surface p-4">
      <p className="text-sm font-bold">Defina a medida das quantidades já cadastradas</p>
      <p className="text-xs text-ink/70">Este insumo estava em unidades. Informe se o estoque e as receitas atuais já representam {form.unidade} ou se representam embalagens inteiras.</p>
      <label htmlFor="entry-conversion" className="block text-xs font-bold">As quantidades atuais representam</label>
      <select id="entry-conversion" required value={form.conversaoEstoque} onChange={e => update('conversaoEstoque', e.target.value)} className={fieldClass}>
        <option value="">Selecione para preservar a medida correta...</option>
        <option value="medida">Já estão em {form.unidade}: manter os números</option>
        <option value="embalagens">Embalagens: multiplicar pelo conteúdo de cada uma</option>
      </select>
    </Reveal>
    <div className="bg-surface border-2 border-ink rounded-xl p-4 text-sm space-y-2">
      <p>Estoque cadastrado: <strong>{formatQuantity(selected?.quantidade ?? 0, stockUnit(selected))}</strong></p>
      {preview ? <>
        <p>Estoque após entrada: <strong>{formatQuantity(preview.after, form.unidade)}</strong></p>
        <p>Custo por {form.unidade}: <strong>{formatUnitCost(Number(form.precoEmbalagem) / Number(form.quantidadeEmbalagem))}</strong></p>
        <p>Valor da entrada: <strong>{formatCurrency(preview.total)}</strong></p>
      </> : <p className="text-xs text-ink/70">Preencha os dados da embalagem e a quantidade recebida para conferir o estoque e o custo.</p>}
    </div>
    <Reveal open={!!error} as="p" role="alert" className="text-red-800 bg-red-50 rounded-xl p-3 text-sm">{error}</Reveal>
    <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onCancel} className="pop-button px-4 py-2.5 rounded-xl bg-white">Cancelar</button><button type="submit" disabled={pending} className="pop-button px-4 py-2.5 rounded-xl bg-banana">{pending ? 'Registrando…' : 'Registrar Entrada'} <BoxIcon size={22} /></button></div>
  </form>;
}
