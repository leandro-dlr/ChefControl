import { AnimatePresence } from 'motion/react';
import { MotionItem } from '../components/ui/Motion';
import CalendarIcon from '../components/ui/CalendarIcon';
import { Banknote, ClipboardList, MoreHorizontal, Package, Truck } from 'lucide-react';
import { formatCurrency, formatDate, getStatusConfig, getInitials } from '../utils/helpers';
import { profileName } from '../utils/profile';

export default function Dashboard({ profile, pedidos, insumos, setCurrentView }) {
  const pendingOrders = pedidos.filter(p => p.status === 'pendente' || p.status === 'producao').length;
  const revenue = pedidos.filter(p => p.status === 'entregue' || p.status === 'pronto').reduce((acc, p) => acc + p.total, 0);
  const lowStock = insumos.filter(i => i.quantidade <= i.alertaBaixo);
  const deliveries = pedidos.filter(p => p.status !== 'entregue').sort((a, b) => a.dataEntrega.localeCompare(b.dataEntrega));
  const shownDeliveries = deliveries.slice(0, 3);
  const avatarColors = ['bg-[#FF8080]', 'bg-[#4DB6AC]', 'bg-[#81C784]'];
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-3">
      <section>
        <span className="inline-block bg-banana border-[2.5px] border-ink rounded-lg px-3 py-1 mb-2 text-xs font-black uppercase tracking-wider">Resumo do dia</span>
        <h2 className="page-title break-words">Olá, {profileName(profile)}!</h2>
        <p className="text-ink/70 text-sm mt-1">Aqui está o resumo fresquinho da sua confeitaria hoje!</p>
      </section>
      <section aria-label="Resumo da confeitaria" className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="pop-panel metric-card">
          <div className="metric-header"><h3 className="summary-label">Pedidos em Andamento</h3><span className="metric-tab bg-banana">Na Bancada</span></div>
          <div className="flex items-center gap-4"><div className="metric-icon"><ClipboardList size={32} strokeWidth={1.75} aria-hidden="true" /></div><span className="font-display text-4xl font-black">{pendingOrders}</span></div>
          <p className="metric-footer">{deliveries.length ? `Próxima entrega: ${formatDate(deliveries[0].dataEntrega)}` : 'Nenhuma entrega pendente'}</p>
        </div>
        <div className="pop-panel metric-card">
          <div className="metric-header"><h3 className="summary-label">Faturamento</h3><span className="metric-tab bg-[#48BB78]/20 text-[#1E7E34]">Vendas</span></div>
          <div className="flex items-center gap-4"><div className="metric-icon"><Banknote size={32} strokeWidth={1.75} aria-hidden="true" /></div><span className="font-display text-4xl font-black">{formatCurrency(revenue)}</span></div>
          <p className="metric-footer">Pedidos prontos e entregues</p>
        </div>
        <div className="pop-panel metric-card">
          <div className="metric-header"><h3 className="summary-label">Alertas de Estoque</h3><span className={`metric-tab ${lowStock.length ? 'bg-pop-orange/20 text-[#B33E2A]' : 'bg-[#48BB78]/20 text-[#1E7E34]'}`}>{lowStock.length ? 'Atenção Imediata' : 'Estoque em dia'}</span></div>
          <div className="flex items-center gap-4"><div className="metric-icon"><Package size={32} strokeWidth={1.75} aria-hidden="true" /></div><span className="font-display text-4xl font-black">{lowStock.length}</span></div>
          <p className="metric-footer">{lowStock.length ? `● Reabastecer: ${lowStock.map(i => i.nome).join(', ')}` : 'Todos os ingredientes acima do nível de alerta.'}</p>
        </div>
      </section>
      <section className="pop-panel overflow-hidden">
        <div className="p-6 border-b-[2.5px] border-ink bg-[#FBF5E8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3"><Truck size={24} className="shrink-0" aria-hidden="true" /><div><h3 className="text-lg font-extrabold">Próximas Entregas</h3><p className="text-xs text-ink/70 mt-1">Pedidos agendados que ainda precisam ser entregues</p></div></div>
          <button onClick={() => setCurrentView('pedidos')} className="pop-button self-start bg-white hover:bg-banana rounded-xl px-4 py-2 text-xs">Ver todos</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm font-semibold">
            <thead><tr><th scope="col" className="p-4">Cliente & Produto</th><th scope="col" className="p-4">Data de Entrega</th><th scope="col" className="p-4">Status</th><th scope="col" className="p-4">Valor</th><th scope="col" className="p-4 text-center">Ações</th></tr></thead>
            <tbody><AnimatePresence initial={false}>
              {shownDeliveries.map((p, index) => {
                const config = getStatusConfig(p.status);
                const StatusIcon = config.icon;
                return (
                  <MotionItem as="tr" layout key={p.id}>
                    <td className="p-4"><div className="flex items-center gap-3"><span className={`w-9 h-9 shrink-0 rounded-full border-[2.5px] border-ink flex items-center justify-center text-xs font-bold ${avatarColors[index]}`}>{getInitials(p.cliente)}</span><div><p className="font-bold">{p.cliente}</p><p className="text-xs text-ink/60 mt-1">{p.itens}</p></div></div></td>
                    <td className="p-4 whitespace-nowrap"><span className="border-[2.5px] border-ink rounded-lg inline-block px-2.5 py-1 text-xs bg-white"><CalendarIcon /> {formatDate(p.dataEntrega)}</span></td>
                    <td className="p-4"><span className={`pop-badge inline-flex items-center gap-1.5 px-3 py-1 text-xs whitespace-nowrap ${config.bg} ${config.text}`}><StatusIcon size={12} />{config.label}</span></td>
                    <td className="p-4 font-black whitespace-nowrap">{formatCurrency(p.total)}</td>
                    <td className="p-4 text-center"><button aria-label={`Ver pedidos de ${p.cliente}`} onClick={() => setCurrentView('pedidos')} className="border-[2.5px] border-ink bg-white hover:bg-banana rounded-lg px-2 py-1"><MoreHorizontal size={18} /></button></td>
                  </MotionItem>
                );
              })}
              {shownDeliveries.length === 0 && <tr><td colSpan={5} className="p-8 text-center">Todas as encomendas foram entregues!</td></tr>}
            </AnimatePresence></tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
