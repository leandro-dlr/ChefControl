import { useRef, useState } from 'react';
import { User, Lock, Bell, Store, Camera, Trash2, Save, ChevronRight } from 'lucide-react';
import './Perfil.css';

const key = 'chefcontrol-profile';
const defaults = { name: 'Luis Miguel Arcanjo', displayName: 'Chef Luis Miguel', email: 'luismiguel@chefcontrol.com.br', role: 'Head Confeiteiro & Proprietário', business: '', document: '', address: '', photo: '', stock: true, oven: true, summary: true };
const tabs = [['geral', User, 'Geral & Perfil', 'Identidade do Chef'], ['seguranca', Lock, 'Segurança & Acesso', 'Senha e sessões'], ['alertas', Bell, 'Notificações & Alertas', 'Forno e estoque'], ['confeitaria', Store, 'Dados da Confeitaria', 'Endereço e identificação']];
function load() { try { return { ...defaults, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { return { ...defaults }; } }

export default function Perfil({ showToast }) {
  const [saved, setSaved] = useState(load);
  const [draft, setDraft] = useState(saved);
  const [tab, setTab] = useState('geral');
  const photoInput = useRef(null);
  const change = (name, value) => setDraft(previous => ({ ...previous, [name]: value }));
  const save = event => {
    event.preventDefault();
    try { localStorage.setItem(key, JSON.stringify(draft)); setSaved({ ...draft }); showToast('Perfil salvo neste navegador!'); }
    catch { showToast('Não foi possível salvar. Verifique o espaço disponível no navegador.'); }
  };
  const upload = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5 * 1024 * 1024) { showToast('Escolha uma imagem PNG ou JPG de até 5 MB.'); event.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => change('photo', reader.result);
    reader.onerror = () => showToast('Não foi possível abrir a imagem.');
    reader.readAsDataURL(file);
    event.target.value = '';
  };
  const field = (name, label, type = 'text', required = false) => <label className="profile-field"><span>{label}{required && <b className="text-pink"> *</b>}</span><input type={type} value={draft[name]} required={required} onChange={event => change(name, event.target.value)} /></label>;
  const security = <section className="space-y-4"><h2 className="profile-heading"><span>03</span>Segurança &amp; Troca de Senha</h2><div className="profile-inset space-y-4"><h3 className="font-bold flex gap-2 items-center"><Lock size={20} />Credenciais do Painel</h3><p className="text-sm text-ink/70">Troca de senha, autenticação em duas etapas e gerenciamento de sessões estarão disponíveis quando a autenticação for conectada.</p><div className="grid xl:grid-cols-3 gap-4">{['Senha Atual', 'Nova Senha', 'Confirmar Nova Senha'].map(label => <label key={label} className="profile-field"><span>{label}</span><input type="password" placeholder="Disponível em breve" disabled /></label>)}</div></div></section>;
  const alerts = <section className="space-y-4"><h2 className="profile-heading"><span>04</span>Preferências de Alertas da Confeitaria</h2><p className="text-xs text-ink/65">Preferências salvas neste navegador. Envio de alertas e integrações ainda não estão disponíveis.</p><div className="grid xl:grid-cols-3 gap-4">{[['stock', 'Estoque Crítico', 'Avisar sobre insumos abaixo do estoque mínimo.', 'Alta Prioridade'], ['oven', 'Campainha de Forno', 'Preferência por avisos sonoros de produção.', 'Alarme Sonoro'], ['summary', 'Resumo Diário', 'Preferência por um resumo de fechamento.', 'Fechamento']].map(([name, title, text, badge]) => <label key={name} className="profile-alert"><div className="flex justify-between gap-3"><Bell size={22} /><input type="checkbox" checked={draft[name]} onChange={event => change(name, event.target.checked)} className="w-5 h-5 accent-banana" /></div><strong>{title}</strong><p>{text}</p><span>{badge}</span></label>)}</div></section>;
  return <form onSubmit={save} className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div className="space-y-2"><span className="profile-label">Configurações da Conta &amp; Ateliê</span><h1 className="page-title">Perfil &amp; Configurações 🧁</h1><p className="text-sm text-ink/65 max-w-2xl">Gerencie sua identidade de confeiteiro, os dados do ateliê e as preferências da sua estação de trabalho.</p></div><div className="flex gap-3"><button type="button" onClick={() => { setDraft({ ...saved }); showToast('Alterações descartadas.'); }} className="pop-button bg-cream px-4 py-2.5 rounded-xl text-xs">Descartar</button><button type="submit" className="pop-button bg-banana px-4 py-2.5 rounded-xl text-xs flex items-center gap-2"><Save size={16} />Salvar Alterações</button></div></header>
    <div className="profile-shell pop-panel"><aside className="profile-menu"><div><p className="text-[11px] font-extrabold uppercase tracking-widest mb-4">🔴 Menu da Conta <span className="float-right">4 abas</span></p><nav aria-label="Configurações da conta" className="space-y-3">{tabs.map(([id, Icon, title, subtitle]) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)} className={`profile-tab ${tab === id ? 'active' : ''}`}><span className="profile-tab-icon"><Icon size={20} /></span><span className="min-w-0 flex-1"><strong>{title}</strong><small>{subtitle}</small></span><ChevronRight size={16} /></button>)}</nav></div><div className="profile-account"><span className="profile-label">Minha conta</span><p className="font-bold text-sm mt-3 break-words">{saved.name}</p><p className="text-[10px] uppercase text-pink font-bold mt-1">Perfil local</p></div></aside>
    <div className="profile-content space-y-8">
      {tab === 'geral' && <><section className="space-y-4"><h2 className="profile-heading"><span>01</span>Avatar &amp; Identidade do Chef</h2><div className="profile-inset flex flex-wrap items-center justify-between gap-5"><div className="flex items-center gap-5 min-w-0"><div className="profile-photo">{draft.photo ? <img src={draft.photo} alt="Foto do perfil" /> : <User size={56} />}</div><div className="min-w-0"><h3 className="text-lg font-extrabold break-words">{draft.name || 'Seu nome'}</h3><span className="profile-label mt-2">Confeiteiro • Perfil local</span><p className="text-xs text-ink/60 mt-2">Personalize sua identidade no ChefControl.</p></div></div><div><div className="flex gap-3"><button type="button" onClick={() => photoInput.current?.click()} className="pop-button bg-cream px-3 py-2 rounded-xl text-xs flex items-center gap-2"><Camera size={16} />Trocar Foto</button><button type="button" aria-label="Remover foto" onClick={() => change('photo', '')} className="pop-button bg-[#ffdad6] px-3 py-2 rounded-xl"><Trash2 size={16} /></button></div><p className="text-[10px] text-ink/60 mt-3">PNG ou JPG até 5 MB.</p><input type="file" accept="image/png,image/jpeg" ref={photoInput} onChange={upload} hidden /></div></div></section><section className="space-y-4"><h2 className="profile-heading"><span>02</span>Informações Pessoais &amp; Ateliê</h2><div className="grid md:grid-cols-2 gap-5">{field('name', 'Nome Completo', 'text', true)}{field('displayName', 'Nome de Exibição na Cozinha')}{field('email', 'E-mail Principal', 'email', true)}<label className="profile-field"><span>Cargo na Operação</span><select value={draft.role} onChange={event => change('role', event.target.value)}>{['Head Confeiteiro & Proprietário', 'Sous Chef de Pâtisserie', 'Confeiteiro Sênior de Produção', 'Gestor de Faturamento & Loja'].map(role => <option key={role}>{role}</option>)}</select></label></div></section></>}
      {tab === 'seguranca' && security}
      {tab === 'alertas' && alerts}
      {tab === 'confeitaria' && <section className="space-y-5"><h2 className="profile-heading"><span><Store size={16} /></span>Dados da Confeitaria</h2><div className="grid md:grid-cols-2 gap-5">{field('business', 'Nome da Confeitaria / Ateliê')}{field('document', 'CNPJ')}{field('address', 'Endereço')}</div></section>}
    </div></div>
  </form>;
}
