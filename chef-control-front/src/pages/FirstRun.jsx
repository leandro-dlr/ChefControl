import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, HardDrive } from 'lucide-react';
import Logo from '../components/layout/Logo';
import ProfileFields from '../components/ProfileFields';
import SelectionGroup from '../components/ui/SelectionGroup';
import { AnimatedContent, Reveal } from '../components/ui/Motion';
import { emptyProfile } from '../utils/profile';
import './Perfil.css';
import './FirstRun.css';

export default function FirstRun({ onComplete }) {
  const [draft, setDraft] = useState(emptyProfile);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const change = (name, value) => { setDraft(previous => ({ ...previous, [name]: value })); setError(''); };
  const submit = event => {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError('Informe seu nome completo.');
      event.currentTarget.elements.namedItem('name')?.focus();
      return;
    }
    if (step === 0) { setStep(1); setError(''); return; }
    try { onComplete(draft); }
    catch (error) { setError(error.message); }
  };

  return <div className="first-run app-background">
    <header className="first-run-header">
      <Logo />
      <span className="first-run-local"><HardDrive size={16} aria-hidden="true" />Uso local</span>
    </header>
    <main className="first-run-main">
      <div className="space-y-3 mb-6">
        <span className="profile-label">Configuração inicial</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold">Seu espaço de trabalho</h1>
        <p className="text-sm text-ink/70 leading-relaxed">Conte um pouco sobre você e sua confeitaria. Esses dados ficam salvos neste dispositivo e podem ser alterados depois em Perfil.</p>
      </div>
      <form onSubmit={submit} className="pop-panel p-5 sm:p-8 space-y-6" aria-label="Configuração inicial">
        <SelectionGroup as="ol" value={step} aria-label="Etapas da configuração" className="first-run-steps">
          {['Seus dados', 'Sua confeitaria'].map((label, index) => <li key={label}
            data-selected={step === index} aria-current={step === index ? 'step' : undefined}>
            <span className="first-run-step-number">{index < step ? <Check size={16} aria-hidden="true" /> : index + 1}</span>{label}
          </li>)}
        </SelectionGroup>
        <AnimatedContent value={step}>
          <section className="space-y-5" aria-label={step === 0 ? 'Seus dados' : 'Sua confeitaria'}>
            <div>
              <h2 className="text-lg font-extrabold">{step === 0 ? 'Como podemos chamar você?' : 'Dados da sua confeitaria'}</h2>
              <p className="text-xs text-ink/65 mt-2">{step === 0 ? 'Seu nome identifica o administrador do painel. Apenas o nome completo é obrigatório.' : 'Essas informações são opcionais. Você também pode preenchê-las depois.'}</p>
            </div>
            <ProfileFields section={step === 0 ? 'personal' : 'business'} value={draft} onChange={change} prefix="setup" />
          </section>
        </AnimatedContent>
        <Reveal open={!!error} as="p" role="alert" className="rounded-xl bg-red-50 text-red-800 p-3 text-sm">{error}</Reveal>
        <div className="first-run-actions">
          {step === 1 && <button type="button" onClick={() => { setStep(0); setError(''); }} className="pop-button bg-cream rounded-xl px-4 py-3 text-sm inline-flex items-center gap-2"><ArrowLeft size={16} aria-hidden="true" />Voltar</button>}
          <button type="submit" className="pop-button bg-banana rounded-xl px-5 py-3 text-sm inline-flex items-center justify-center gap-2 ml-auto">{step === 0 ? 'Continuar' : 'Concluir configuração'}<ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </form>
      <p className="text-xs text-ink/60 mt-5 flex items-center justify-center gap-2"><HardDrive size={14} aria-hidden="true" />Dados salvos localmente neste computador.</p>
    </main>
  </div>;
}
