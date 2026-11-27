import { LayoutDashboard, ClipboardList, Cake, Wheat } from 'lucide-react';
import Logo from './Logo';
import SelectionGroup from '../ui/SelectionGroup';
import { getInitials } from '../../utils/helpers';
import { profileName } from '../../utils/profile';
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pedidos', label: 'Pedidos', icon: ClipboardList },
  { id: 'produtos', label: 'Produtos', icon: Cake },
  { id: 'insumos', label: 'Insumos', icon: Wheat }
];
export default function Sidebar({ profile, currentView, setCurrentView, pendingOrders, lowStockItems }) {
  return (
    <aside className="w-64 bg-cream border-r-[2.5px] border-ink hidden md:flex flex-col h-full shrink-0 relative z-20 p-6">
      <div className="mb-8"><Logo /></div>
      <SelectionGroup as="nav" value={currentView} aria-label="Navegação principal" className="flex-1 space-y-2">
        {navItems.map(item => {
          const active = currentView === item.id;
          const Icon = item.icon;
          return (
            <button key={item.id} data-selected={active} aria-current={active ? 'page' : undefined} onClick={() => setCurrentView(item.id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl font-display text-sm font-bold border-[2.5px] ${active ? 'border-ink shadow-pop-sm' : 'border-transparent hover:bg-[#F3EAD8]'}`}>
              <Icon size={20} aria-hidden="true" />{item.label}
              {item.id === 'pedidos' && pendingOrders > 0 && <span className="ml-auto bg-pop-orange text-white border-2 border-ink rounded-full text-xs px-2">{pendingOrders}</span>}
              {item.id === 'insumos' && lowStockItems > 0 && <span aria-label={`${lowStockItems} alertas de estoque`} className="ml-auto w-2.5 h-2.5 rounded-full bg-pop-orange" />}
            </button>
          );
        })}
      </SelectionGroup>
      <button type="button" aria-label="Abrir perfil e configurações" onClick={() => setCurrentView('perfil')} className="text-left p-3 hover:bg-banana bg-[#F7F2E7] border-[2.5px] border-ink rounded-2xl flex items-center gap-3">
        <div className="w-10 h-10 shrink-0 overflow-hidden rounded-xl bg-[#2BA0B5] border-2 border-ink flex items-center justify-center text-white text-xs font-black">{profile.photo ? <img src={profile.photo} alt="" className="w-full h-full object-cover" /> : getInitials(profile.name).toLocaleUpperCase('pt-BR')}</div>
        <div className="min-w-0"><p className="text-xs font-bold truncate" title={profileName(profile)}>{profileName(profile)}</p><p className="text-[10px] font-bold uppercase text-ink/60 mt-1 truncate" title={profile.role}>{profile.role}</p></div>
      </button>
    </aside>
  );
}
