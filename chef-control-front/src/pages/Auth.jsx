import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, Store, User } from 'lucide-react';
import Logo from '../components/layout/Logo';
import cakeIcon from '../assets/icons/bolo.png';
import bellIcon from '../assets/icons/sino.png';
import './Auth.css';

function Field({ label, icon: Icon, children, ...props }) {
  return <label className="auth-field"><span>{label}{props.required && <b> *</b>}</span><div className="auth-input-wrap">{Icon && <Icon size={16} aria-hidden="true" />}<input {...props} />{children}</div></label>;
}

export default function Auth({ onEnter }) {
  const [year] = useState(() => new Date().getFullYear());
  const [mode, setMode] = useState('login');
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState('');
  const register = mode === 'register';
  const changeMode = next => { setMode(next); setVisible(false); setNotice(''); };
  const submit = event => { event.preventDefault(); onEnter(); };

  return <div className="auth-page app-background">
    <header className="auth-header">
      <Logo />
      <span className="auth-online hidden sm:flex"><span className="w-2 h-2 rounded-full bg-[#1E7E34]" />Sistema Online • Cozinha Conectada</span>
    </header>
    <main className="auth-main">
      <section className="space-y-6">
        <span className="auth-tag">🧁 Gestão Doce &amp; Eficiente</span>
        <h1 className="text-4xl sm:text-5xl font-black leading-tight">Seu ateliê sob <span className="auth-highlight">controle</span> e sem queimar fornadas!</h1>
        <p className="text-sm sm:text-base text-gray-700 font-medium leading-relaxed">Controle insumos, precifique receitas com custo real e acompanhe encomendas em tempo real com visual leve e divertido.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3.5 pt-2">
          {[[<img src={cakeIcon} alt="" className="w-9 h-9 object-contain" />, 'Ficha Técnica Precisa', 'Cálculo de margem e lucro automático por doce.', '#FFF2E8'], [<img src={bellIcon} alt="" className="w-9 h-9 object-contain" />, 'Avisos na Tela', 'Alerta de ponto de forno e estoque mínimo.', '#E0F2FE']].map(([icon, title, text, color]) => <div className="auth-feature" key={title}><span style={{ background: color }} aria-hidden="true">{icon}</span><div><h2 className="text-xs font-extrabold">{title}</h2><p className="text-[11px] text-gray-600 font-semibold">{text}</p></div></div>)}
        </div>
        <div className="flex items-center gap-3 pt-2"><div className="flex -space-x-2">{['AC', 'FC', 'RS'].map((name, index) => <span className="auth-avatar" style={{ background: ['#FF8080', '#4DB6AC', '#81C784'][index] }} key={name}>{name}</span>)}</div><p className="text-xs font-bold text-gray-700">Mais organização e carinho em cada fornada.</p></div>
      </section>
      <section className="auth-card" aria-label="Acesso ao ChefControl">
        <span className="auth-sticker">✨ Edição Confeiteiro</span>
        <div className="auth-tabs" role="group" aria-label="Tipo de acesso">
          <button type="button" aria-pressed={!register} className={!register ? 'active' : ''} onClick={() => changeMode('login')}>🔑 Entrar na Minha Conta</button>
          <button type="button" aria-pressed={register} className={register ? 'active' : ''} onClick={() => changeMode('register')}>✨ Criar Nova Conta</button>
        </div>
        <form onSubmit={submit} className="space-y-4" key={mode}>
          {register && <div className="auth-grid"><Field label="Seu Nome Completo" name="name" icon={User} autoComplete="name" placeholder="Ex: Luis Miguel Arcanjo" required /><Field label="Nome da Confeitaria / Ateliê" name="business" icon={Store} autoComplete="organization" placeholder="Ex: Doce Sonho Pâtisserie" required /></div>}
          <div><Field label={register ? 'E-mail Profissional' : 'E-mail do Chef / Confeitaria'} name="email" icon={Mail} type="email" autoComplete="email" placeholder="seu-email@confeitaria.com" required /></div>
          {!register && <div className="text-right -mb-2"><button type="button" className="text-[11px] font-bold text-pink hover:underline" onClick={() => setNotice('A recuperação de senha estará disponível quando a autenticação for conectada.')}>Esqueci a senha</button></div>}
          <div><Field label={register ? 'Criar Senha' : 'Senha de Acesso'} name="password" icon={Lock} type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} placeholder={register ? 'Mínimo 8 caracteres' : 'Sua senha secreta'} required><button type="button" className="auth-eye" aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></Field>
          </div>
          {!register && <div className="flex flex-wrap items-center justify-between gap-2 py-1"><label className="flex items-center gap-2 text-xs font-bold text-gray-700"><input type="checkbox" className="accent-banana w-4 h-4" />Lembrar estação de trabalho</label><span className="text-[10px] font-bold text-gray-500">Disponível em breve</span></div>}
          <button type="submit" className={`auth-submit ${register ? 'register' : ''}`}><span>{register ? 'Experimentar Minha Confeitaria' : 'Acessar Painel da Cozinha'}</span>{register ? <Sparkles size={16} /> : <ArrowRight size={16} />}</button>
        </form>
        {notice && <p role="status" className="mt-4 text-xs font-semibold text-pink">{notice}</p>}
      </section>
    </main>
    <footer className="auth-footer">ChefControl Confeitaria &amp; Pâtisserie © {year} • Feito com açúcar, afeto e código artesanal 🧁</footer>
  </div>;
}
