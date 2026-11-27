import { useEffect, useId, useRef } from 'react';
import { m, useIsPresent } from 'motion/react';
import { X } from 'lucide-react';
import { easeOut, motionDuration, useMotionSettings } from '../../utils/motion';

export default function FormDialog({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const present = useIsPresent();
  const { gentle, duration } = useMotionSettings();
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected && !previousFocus.closest('[inert]')) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);
  const dismiss = () => { if (present) onClose(); };
  return (
    <m.dialog ref={ref} aria-labelledby={titleId} inert={!present} data-present={present}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => {
        if (event.target !== ref.current) return;
        const box = ref.current.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dismiss();
      }}
      initial={{ opacity: 0, y: gentle ? 0 : 12, scale: gentle ? 1 : 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: gentle ? 0 : 12, scale: gentle ? 1 : 0.96 }}
      transition={{ duration: gentle ? duration : motionDuration.panel, ease: easeOut }}
      className="form-dialog m-auto w-[calc(100%_-_2rem)] max-w-2xl max-h-[90dvh] p-0 bg-cream text-ink border-[3px] border-ink rounded-2xl shadow-pop-lg">
      <div className="p-5 border-b-[2.5px] border-ink bg-surface flex items-center justify-between gap-3"><h2 id={titleId} className="text-xl font-extrabold">{title}</h2><button type="button" aria-label="Fechar formulário" onClick={dismiss} className="p-2 border-2 border-ink rounded-xl bg-white hover:bg-banana"><X size={18} /></button></div>
      <div className="p-5 sm:p-6">{children}</div>
    </m.dialog>
  );
}
