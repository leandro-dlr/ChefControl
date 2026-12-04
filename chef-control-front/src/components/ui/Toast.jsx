import { Toaster } from 'sonner';

export default function Toast() {
  return <Toaster position="top-right" closeButton duration={3000} gap={12}
    offset={{ top: 96, right: 24 }} mobileOffset={{ top: 96 }} visibleToasts={3}
    containerAriaLabel="Notificações"
    toastOptions={{ closeButtonAriaLabel: 'Fechar mensagem', style: {
      background: 'var(--color-cream)', color: 'var(--color-ink)',
      border: '3px solid var(--color-ink)', borderRadius: '16px',
      boxShadow: '4px 4px 0 var(--color-ink)', fontFamily: 'var(--font-sans)',
    } }} />;
}
