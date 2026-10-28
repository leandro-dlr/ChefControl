import { Check, X } from 'lucide-react';

export default function Toast({ toast, setToast }) {
  if (!toast.show) return null;
  return (
    <div role="status" className="fixed top-5 right-4 left-4 sm:left-auto sm:max-w-md z-50 flex items-center gap-3 p-4 text-ink bg-cream rounded-2xl border-[3px] border-ink shadow-pop-lg">
      <div className="shrink-0 w-8 h-8 bg-mint rounded-xl border-2 border-ink flex items-center justify-center"><Check size={16} /></div>
      <p className="text-sm font-medium">{toast.message}</p>
      <button aria-label="Fechar mensagem" onClick={() => setToast({ show: false, message: '' })} className="shrink-0 ml-auto bg-white hover:bg-banana rounded-xl border-2 border-ink p-1.5"><X size={16} /></button>
    </div>
  );
}
