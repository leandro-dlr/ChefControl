import BoxIcon from './ui/BoxIcon';
import { useRef, useState } from 'react';
import { formatCurrency } from '../utils/helpers';

const fieldClass = 'w-full border-2 border-ink rounded-xl bg-white p-3 text-sm';
export default function EntradaForm({ insumos, selectedId, onSave, onCancel }) {
  const initial = insumos.find(i => i.id === selectedId) ?? insumos[0];
  const [form, setForm] = useState({ insumoId: initial ? String(initial.id) : 'novo', quantidade: '', custo: initial ? String(initial.custo) : '', nome: '', alertaBaixo: '0' });
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const selected = insumos.find(i => i.id === Number(form.insumoId));
  const update = (key, value) => { setForm(prev => ({ ...prev, [key]: value })); setError(''); };
  const submit = async e => {
    e.preventDefault(); if (submitting.current) return; submitting.current = true;
    try { await onSave(form); } catch (err) { setError(err.message); } finally { submitting.current = false; }
  };
  return <form onSubmit={submit} className="space-y-5">
    <div><label htmlFor="entry-item" className="block text-sm font-bold mb-2">Ingrediente / Material</label><select id="entry-item" value={form.insumoId} onChange={e => { const item = insumos.find(i => i.id === Number(e.target.value)); setForm(prev => ({ ...prev, insumoId: e.target.value, custo: item ? String(item.custo) : '' })); setError(''); }} className={fieldClass}>{insumos.map(i => <option key={i.id} value={i.id}>{i.nome}</option>)}<option value="novo">+ Cadastrar novo insumo</option></select></div>
    {form.insumoId === 'novo' && <div className="grid sm:grid-cols-2 gap-4"><div><label htmlFor="entry-name" className="block text-sm font-bold mb-2">Nome e unidade do insumo *</label><input id="entry-name" required maxLength={120} placeholder="Ex.: Farinha de Trigo (Kg)" value={form.nome} onChange={e => update('nome', e.target.value)} className={fieldClass} /></div><div><label htmlFor="entry-alert" className="block text-sm font-bold mb-2">Alerta mínimo *</label><input id="entry-alert" type="number" required min="0" step="0.000001" value={form.alertaBaixo} onChange={e => update('alertaBaixo', e.target.value)} className={fieldClass} /></div></div>}
    <div className="grid sm:grid-cols-2 gap-4"><div><label htmlFor="entry-quantity" className="block text-sm font-bold mb-2">Quantidade recebida *</label><input id="entry-quantity" type="number" required min="0.000001" max="1000000" step="0.000001" value={form.quantidade} onChange={e => update('quantidade', e.target.value)} className={fieldClass} /><p className="text-xs text-ink/70 mt-2">Use a unidade indicada no nome do insumo.</p></div><div><label htmlFor="entry-cost" className="block text-sm font-bold mb-2">Custo por unidade (R$) *</label><input id="entry-cost" type="number" required min="0" max="1000000" step="0.01" value={form.custo} onChange={e => update('custo', e.target.value)} className={fieldClass} /><p className="text-xs text-ink/70 mt-2">Atualiza o custo unitário desse insumo.</p></div></div>
    <div className="bg-surface border-2 border-ink rounded-xl p-4 text-sm space-y-1"><p>Estoque atual: <strong>{(selected?.quantidade ?? 0).toLocaleString('pt-BR')}</strong></p><p>Estoque após entrada: <strong>{((selected?.quantidade ?? 0) + (Number(form.quantidade) || 0)).toLocaleString('pt-BR')}</strong></p><p>Valor da entrada: <strong>{formatCurrency((Number(form.quantidade) || 0) * (Number(form.custo) || 0))}</strong></p></div>
    {error && <p role="alert" className="text-red-800 bg-red-50 rounded-xl p-3 text-sm">{error}</p>}
    <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onCancel} className="pop-button px-4 py-2.5 rounded-xl bg-white">Cancelar</button><button type="submit" className="pop-button px-4 py-2.5 rounded-xl bg-banana">Registrar Entrada <BoxIcon size={22} /></button></div>
  </form>;
}
