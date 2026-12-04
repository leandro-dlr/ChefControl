import { useRef, useState } from 'react';

export default function ConfirmDelete({ path, message, done, stockOption, confirmLabel = 'Excluir', onConfirm, onCancel }) {
  const [restore, setRestore] = useState(stockOption?.initial ?? false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const submit = async event => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setPending(true); setError('');
    try { await onConfirm(stockOption ? `${path}?devolverEstoque=${restore}` : path, done); }
    catch (error) { setError(error.message); }
    finally { submitting.current = false; setPending(false); }
  };
  return <form aria-busy={pending} onSubmit={submit} className="space-y-5">
    <p className="text-sm">{message}</p>
    {stockOption && <label className="flex items-start gap-3 text-sm font-bold"><input type="checkbox" className="mt-1" checked={restore} onChange={event => setRestore(event.target.checked)} />Devolver ao estoque os insumos deste pedido</label>}
    {error && <p role="alert" className="text-red-800 bg-red-50 rounded-xl p-3 text-sm">{error}</p>}
    <div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onCancel} className="pop-button px-4 py-2.5 rounded-xl bg-white">Cancelar</button><button type="submit" disabled={pending} className="pop-button px-4 py-2.5 rounded-xl bg-pop-orange text-white">{pending ? 'Aguarde…' : confirmLabel}</button></div>
  </form>;
}
