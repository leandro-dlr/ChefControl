import CalendarIcon from '../ui/CalendarIcon';
import { Bell, Plus, UserRound } from 'lucide-react';
import { useState } from 'react';
import Logo from './Logo';
import Tooltip from '../ui/Tooltip';
export default function Topbar({ setCurrentView, lowStockItems, currentView, onNewOrder }) {
  const [date] = useState(() => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date()));
  return (
    <header className="bg-cream border-b-[2.5px] border-ink px-4 md:px-8 py-4 min-h-20 flex flex-wrap items-center justify-between gap-3 z-10 shrink-0">
      <div className="md:hidden"><Logo /></div>
      <div className="hidden md:flex items-center gap-2 bg-[#FAF6EF] border-[2.5px] border-ink rounded-xl px-4 py-2 text-xs font-bold"><CalendarIcon /> Hoje, {date}</div>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Editar perfil local" onClick={() => setCurrentView('perfil')} className="border-[2.5px] border-ink bg-[#FAF6EF] hover:bg-banana rounded-xl p-2.5"><UserRound size={20} aria-hidden="true" /></button>
        {currentView === 'dashboard' && <span className="hidden xl:inline-flex items-center gap-2 rounded-full border-[2.5px] border-ink bg-[#48BB78]/20 text-[#1E7E34] px-3 py-1.5 text-xs font-bold"><span className="w-2 h-2 rounded-full bg-[#1E7E34]" />Painel da cozinha</span>}
        <Tooltip label={lowStockItems ? lowStockItems === 1 ? '1 item precisa de reposição' : `${lowStockItems} itens precisam de reposição` : 'Estoque em dia'}><button aria-label={`Ver alertas de estoque: ${lowStockItems}`} onClick={() => setCurrentView('insumos')} className="relative border-[2.5px] border-ink bg-[#FAF6EF] hover:bg-banana rounded-xl p-2.5">
          <Bell size={20} />{lowStockItems > 0 && <span className="absolute -top-2 -right-2 bg-pop-orange border border-ink rounded-full text-white text-[10px] min-w-4 px-1">{lowStockItems}</span>}
        </button></Tooltip>
        {currentView !== 'pedidos' && currentView !== 'novo-pedido' && <button onClick={onNewOrder} className="pop-button bg-pop-orange hover:bg-[#C9432D] text-white rounded-xl px-3 md:px-5 py-2.5 text-xs font-extrabold flex items-center gap-2"><Plus size={16} />Novo Pedido</button>}
      </div>
    </header>
  );
}
