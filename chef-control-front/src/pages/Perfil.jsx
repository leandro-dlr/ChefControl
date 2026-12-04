import { useRef, useState } from 'react';
import { User, Bell, Store, Camera, Trash2, Save, ChevronRight, Percent } from 'lucide-react';
import ProfileFields from '../components/ProfileFields';
import SelectionGroup from '../components/ui/SelectionGroup';
import { AnimatedContent, Reveal } from '../components/ui/Motion';
import Tooltip from '../components/ui/Tooltip';
import DecimalInput from '../components/ui/DecimalInput';
import { formatCurrency } from '../utils/helpers';
import { MAX_MARKUP_PERCENT, suggestedPrice } from '../utils/pricing';
import './Perfil.css';

const tabs = [
  ['geral', User, 'Geral & Perfil', 'Identidade do Chef'],
  ['alertas', Bell, 'Notificações & Alertas', 'Forno e estoque'],
  ['confeitaria', Store, 'Dados da Confeitaria', 'Endereço e identificação'],
  ['precificacao', Percent, 'Precificação', 'Ganho e preço sugerido'],
];

export default function Perfil({ profile, onSave, showToast }) {
  const [draft, setDraft] = useState(profile);
  const [tab, setTab] = useState('geral');
  const [error, setError] = useState('');
  const photoInput = useRef(null);
  const examplePrice = suggestedPrice(10, draft.markupPercent);
  const change = (name, value) => { setDraft(previous => ({ ...previous, [name]: value })); setError(''); };
  const save = event => {
    event.preventDefault();
    try { setDraft(onSave(draft)); setError(''); }
    catch (error) { setError(error.message); }
  };
  const upload = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      showToast('Escolha uma imagem PNG ou JPG de até 5 MB.'); event.target.value = ''; return;
    }
    const reader = new FileReader();
    reader.onload = () => change('photo', reader.result);
    reader.onerror = () => showToast('Não foi possível abrir a imagem.');
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return <form onSubmit={save} className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-2"><span className="profile-label">Configurações do Perfil &amp; Ateliê</span><h1 className="page-title">Perfil &amp; Configurações</h1><p className="text-sm text-ink/65 max-w-2xl">Gerencie sua identidade de confeiteiro, os dados do ateliê e as preferências da sua estação de trabalho.</p></div>
      <div className="flex gap-3">
        <button type="button" onClick={() => { setDraft({ ...profile }); setError(''); showToast('Alterações descartadas.'); }} className="pop-button bg-cream px-4 py-2.5 rounded-xl text-xs">Descartar</button>
        <button type="submit" className="pop-button bg-banana px-4 py-2.5 rounded-xl text-xs flex items-center gap-2"><Save size={16} aria-hidden="true" />Salvar Alterações</button>
      </div>
    </header>
    <Reveal open={!!error} as="p" role="alert" className="bg-red-50 text-red-800 rounded-xl p-3 text-sm">{error}</Reveal>
    <div className="profile-shell pop-panel">
      <aside className="profile-menu">
        <div><p className="text-[11px] font-extrabold uppercase tracking-widest mb-4">Menu do Perfil <span className="float-right">{tabs.length} abas</span></p>
          <SelectionGroup as="nav" value={tab} aria-label="Configurações do perfil" className="selection-group--profile space-y-3">
            {tabs.map(([id, Icon, title, subtitle]) => <button key={id} type="button" data-selected={tab === id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)} className={`profile-tab ${tab === id ? 'active' : ''}`}><span className="profile-tab-icon"><Icon size={20} aria-hidden="true" /></span><span className="min-w-0 flex-1"><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={16} aria-hidden="true" /></button>)}
          </SelectionGroup>
        </div>
        <div className="profile-account"><span className="profile-label">Meu perfil</span><p className="font-bold text-sm mt-3 break-words">{profile.name}</p><p className="text-[10px] uppercase text-pink font-bold mt-1">Salvo neste dispositivo</p></div>
      </aside>
      <div className="profile-content"><AnimatedContent value={tab} className="space-y-8">
        {tab === 'geral' && <>
          <section className="space-y-4">
            <h2 className="profile-heading"><span>01</span>Avatar &amp; Identidade do Chef</h2>
            <div className="profile-inset flex flex-wrap items-center justify-between gap-5">
              <div className="flex items-center gap-5 min-w-0">
                <div className="profile-photo">{draft.photo ? <img src={draft.photo} alt="Foto do perfil" /> : <User size={56} aria-hidden="true" />}</div>
                <div className="min-w-0"><h3 className="text-lg font-extrabold break-words">{draft.name || 'Seu nome'}</h3><span className="profile-label mt-2">Perfil local</span><p className="text-xs text-ink/60 mt-2">Personalize sua identidade no ChefControl.</p></div>
              </div>
              <div><div className="flex gap-3">
                <button type="button" onClick={() => photoInput.current?.click()} className="pop-button bg-cream px-3 py-2 rounded-xl text-xs flex items-center gap-2"><Camera size={16} aria-hidden="true" />Trocar Foto</button>
                <Tooltip label="Remover foto"><button type="button" aria-label="Remover foto" onClick={() => change('photo', '')} className="pop-button bg-[#ffdad6] px-3 py-2 rounded-xl"><Trash2 size={16} aria-hidden="true" /></button></Tooltip>
              </div><p className="text-[10px] text-ink/60 mt-3">PNG ou JPG até 5 MB.</p><input type="file" accept="image/png,image/jpeg" ref={photoInput} onChange={upload} hidden /></div>
            </div>
          </section>
          <section className="space-y-4"><h2 className="profile-heading"><span>02</span>Informações Pessoais &amp; Ateliê</h2><ProfileFields section="personal" value={draft} onChange={change} /></section>
        </>}
        {tab === 'alertas' && <section className="space-y-4">
          <h2 className="profile-heading"><span>03</span>Preferências de Alertas da Confeitaria</h2>
          <p className="text-xs text-ink/65">Em breve: o envio de alertas ainda não está disponível, por isso as opções estão desativadas.</p>
          <div className="grid xl:grid-cols-3 gap-4">{[['stock', 'Estoque Crítico', 'Avisar sobre insumos abaixo do estoque mínimo.', 'Alta Prioridade'], ['oven', 'Campainha de Forno', 'Preferência por avisos sonoros de produção.', 'Alarme Sonoro'], ['summary', 'Resumo Diário', 'Preferência por um resumo de fechamento.', 'Fechamento']].map(([name, title, text, badge]) => <label key={name} className="profile-alert"><div className="flex justify-between gap-3"><Bell size={22} aria-hidden="true" /><span className="profile-switch"><input type="checkbox" aria-label={title} disabled checked={false} onChange={event => change(name, event.target.checked)} /><span className="profile-switch-track" aria-hidden="true" /></span></div><strong>{title}</strong><p>{text}</p><span>{badge}</span></label>)}</div>
        </section>}
        {tab === 'confeitaria' && <section className="space-y-5"><h2 className="profile-heading"><span><Store size={16} aria-hidden="true" /></span>Dados da Confeitaria</h2><ProfileFields section="business" value={draft} onChange={change} /></section>}
        {tab === 'precificacao' && <section className="space-y-5">
          <h2 className="profile-heading"><span><Percent size={16} aria-hidden="true" /></span>Preço de venda sugerido</h2>
          <p className="text-sm text-ink/70">Defina quanto deseja ganhar sobre o custo dos ingredientes. Essa porcentagem será usada nas sugestões de todas as receitas.</p>
          <div className="profile-inset space-y-4">
            <label className="profile-field max-w-sm" htmlFor="profile-markup">Ganho sobre o custo (%)
              <DecimalInput id="profile-markup" aria-describedby="profile-markup-help" required min="0" max={MAX_MARKUP_PERCENT} value={draft.markupPercent} onValueChange={value => change('markupPercent', value)} />
            </label>
            <p id="profile-markup-help" className="text-xs text-ink/65">Preço sugerido = custo dos ingredientes + a porcentagem de ganho sobre esse custo. O valor inicial é 50%; você pode alterá-lo.</p>
            <div className="rounded-xl border-2 border-ink bg-cream p-4 text-sm space-y-1" aria-label="Exemplo de preço sugerido">
              <p>Custo de exemplo: <strong>{formatCurrency(10)}</strong></p>
              <p>Valor de venda sugerido: <strong>{examplePrice === null ? '—' : formatCurrency(examplePrice)}</strong></p>
            </div>
          </div>
          <p className="text-xs text-ink/65">Salve as alterações para atualizar as sugestões. Você continua escolhendo o preço de venda de cada receita; os preços já cadastrados são mantidos.</p>
        </section>}
      </AnimatedContent></div>
    </div>
  </form>;
}
