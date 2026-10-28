import { LayoutDashboard, ClipboardList, Cake, Wheat, User } from 'lucide-react';
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'pedidos', label: 'Pedidos', icon: ClipboardList },
  { id: 'produtos', label: 'Produtos', icon: Cake },
  { id: 'insumos', label: 'Insumos', icon: Wheat },
  { id: 'perfil', label: 'Perfil', icon: User }
];
export default function MobileNav({ currentView, setCurrentView }) {
  return (
    <nav aria-label="Navegação principal" className="md:hidden bg-cream border-t-[2.5px] border-ink flex justify-around gap-1 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-20 shrink-0">
      {navItems.map(item => {
        const active = currentView === item.id;
        const Icon = item.icon;
        return <button key={item.id} aria-current={active ? 'page' : undefined} onClick={() => setCurrentView(item.id)} className={`flex flex-col items-center gap-1 px-2 py-2 rounded-xl border-2 ${active ? 'bg-banana border-ink shadow-pop-sm' : 'border-transparent hover:bg-surface'}`}><Icon size={20} aria-hidden="true" /><span className="text-[10px] font-bold">{item.label}</span></button>;
      })}
    </nav>
  );
}
