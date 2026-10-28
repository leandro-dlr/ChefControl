import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function FormDialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="form-dialog-title" onCancel={onClose} className="m-auto w-[calc(100%_-_2rem)] max-w-2xl max-h-[90dvh] p-0 bg-cream text-ink border-[3px] border-ink rounded-2xl shadow-pop-lg backdrop:bg-ink/50">
      <div className="p-5 border-b-[2.5px] border-ink bg-surface flex items-center justify-between gap-3"><h2 id="form-dialog-title" className="text-xl font-extrabold">{title}</h2><button type="button" aria-label="Fechar formulário" onClick={onClose} className="p-2 border-2 border-ink rounded-xl bg-white hover:bg-banana"><X size={18} /></button></div>
      <div className="p-5 sm:p-6">{children}</div>
    </dialog>
  );
}
