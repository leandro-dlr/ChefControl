import CalendarIcon from '../components/ui/CalendarIcon';
import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { MotionItem } from '../components/ui/Motion';
import SelectionGroup from '../components/ui/SelectionGroup';
import Select from '../components/ui/Select';
import { Plus, Search } from 'lucide-react';
import { formatDate, getStatusConfig, getInitials, plural } from '../utils/helpers';
const filters = [ ['todos', 'Todos'], ['pendente', 'Pendentes'], ['producao', 'Em Produção'], ['pronto', 'Prontos'], ['entregue', 'Entregues'] ];
const pageSize = 8;
const statusOptions = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'producao', label: 'Em Produção' },
  { value: 'pronto', label: 'Pronto' },
  { value: 'entregue', label: 'Entregue' },
];
export default function Pedidos({ pedidos, changeStatus, onNewOrder, onDelete }) {
  const [filter, setFilter] = useState('todos');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const filtered = pedidos.filter(p => (filter === 'todos' || p.status === filter) && normalize(`${p.cliente} ${p.itens}`).includes(normalize(search.trim())));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-3">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div><h2 className="page-title">Gestão de Pedidos</h2><p className="text-ink/70 text-sm mt-1">Acompanhe e atualize o status das encomendas.</p></div>
        <button onClick={onNewOrder} className="pop-button self-start bg-[#FF8000] hover:bg-pop-orange text-white px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2"><Plus size={16} />Novo Pedido</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SelectionGroup value={filter} aria-label="Filtrar pedidos por status" className="selection-group--filters flex flex-wrap gap-2">
          {filters.map(([value, label]) => <button key={value} data-selected={filter === value} aria-pressed={filter === value} onClick={() => { setFilter(value); setPage(1); }} className={`px-3 py-2 rounded-full border-[2.5px] border-ink text-xs font-bold ${filter === value ? 'text-white' : 'bg-white hover:bg-surface'}`}>{label} ({value === 'todos' ? pedidos.length : pedidos.filter(p => p.status === value).length})</button>)}
        </SelectionGroup>
        <div className="relative w-full sm:w-72"><Search size={16} className="absolute left-3 top-3 text-ink/60" /><input aria-label="Buscar pedidos por cliente ou doce" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Buscar por cliente ou doce..." className="w-full pl-9 pr-4 py-2.5 bg-white border-[2.5px] border-ink rounded-full text-xs font-semibold" /></div>
      </div>
      <div className="pop-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm font-semibold whitespace-nowrap">
            <thead><tr>{['ID', 'Cliente', 'Itens', 'Data de Entrega', 'Status Atual', 'Mudar Status', 'Ações'].map(label => <th scope="col" key={label} className="p-4">{label}</th>)}</tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
              {visible.map((p, index) => {
                const config = getStatusConfig(p.status);
                const StatusIcon = config.icon;
                return <MotionItem as="tr" key={p.id} layout>
                  <td className="p-4 font-black">#{p.id}</td>
                  <td className="p-4"><div className="flex items-center gap-2"><span className={`w-8 h-8 border-[2.5px] border-ink rounded-full flex items-center justify-center text-xs font-black ${['bg-[#FFE58F]', 'bg-[#B5F5EC]', 'bg-[#D9F7BE]', 'bg-[#EFDBFF]'][index % 4]}`}>{getInitials(p.cliente)}</span>{p.cliente}</div></td>
                  <td className="p-4 text-ink/70 truncate max-w-xs" title={p.itens}>{p.itens}</td>
                  <td className="p-4"><span className="inline-block border-[2.5px] border-ink rounded-lg bg-white px-2.5 py-1 text-xs"><CalendarIcon /> {formatDate(p.dataEntrega)}</span></td>
                  <td className="p-4"><span className={`pop-badge inline-flex items-center gap-1.5 px-3 py-1 text-xs ${config.bg} ${config.text}`}><StatusIcon size={12} />{config.label}</span></td>
                  <td className="p-4"><Select aria-label={`Status do pedido #${p.id} de ${p.cliente}`} value={p.status} onValueChange={value => changeStatus(p.id, value)} options={statusOptions} className="px-3 py-1.5 bg-white text-xs font-bold" /></td>
                  <td className="p-4"><button aria-label={`Excluir pedido #${p.id} de ${p.cliente}`} onClick={() => onDelete(p.id)} className="px-3 py-1.5 border-[2.5px] border-ink rounded-lg bg-white text-xs font-bold text-[#B33E2A] hover:bg-surface">Excluir</button></td>
                </MotionItem>;
              })}
              {visible.length === 0 && <MotionItem as="tr" key="empty"><td colSpan={7} className="p-8 text-center text-ink/70">Nenhum pedido encontrado para essa busca.</td></MotionItem>}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
        <div className="p-4 bg-surface border-t-[2.5px] border-ink flex flex-wrap justify-between items-center gap-3 text-xs font-bold"><span>Mostrando {visible.length} de {plural(filtered.length, 'encomenda', 'encomendas')}</span><div className="flex gap-1"><button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="px-3 py-1 bg-white border-2 border-ink rounded-lg">Anterior</button><span aria-label={`Página ${currentPage} de ${pageCount}`} className="px-3 py-1 bg-ink text-white border-2 border-ink rounded-lg">{currentPage}</span><button disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} className="px-3 py-1 bg-white border-2 border-ink rounded-lg">Próximo</button></div></div>
      </div>
    </div>
  );
}
