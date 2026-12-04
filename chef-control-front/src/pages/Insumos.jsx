import { AnimatePresence } from 'motion/react';
import { MotionItem } from '../components/ui/Motion';
import BoxIcon from '../components/ui/BoxIcon';
import { AlertTriangle, Banknote, Check, Truck, Wheat } from 'lucide-react';
import { formatCurrency, plural } from '../utils/helpers';
import { formatQuantity, formatUnitCost, stockUnit, unitCost } from '../utils/units';
export default function Insumos({ insumos, entradas = [], onEntry, onDelete, onReverseEntry }) {
  // Só a entrada mais recente de cada insumo pode ser estornada.
  const latest = new Set(Object.values(Object.fromEntries(entradas.map(entry => [entry.insumoId, entry.id]))));
  const lowStock = insumos.filter(i => i.quantidade <= i.alertaBaixo);
  const stockValue = insumos.reduce((sum, i) => sum + i.quantidade * unitCost(i), 0);
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-3">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div><h2 className="page-title">Controle de Estoque</h2><p className="text-ink/70 text-sm mt-1">Gerencie seus ingredientes e receba alertas de baixa.</p></div>
        <button onClick={() => onEntry()} className="pop-button self-start bg-banana hover:bg-surface px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2"><BoxIcon size={20} />Registrar Entrada</button>
      </div>
      <section aria-label="Resumo do estoque" className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="pop-panel p-5"><div className="flex justify-between gap-2"><span className="metric-tab bg-pop-orange/20 text-[#B33E2A]">Atenção ao Estoque</span><AlertTriangle size={22} className="shrink-0 text-[#B33E2A]" aria-hidden="true" /></div><div className="mt-3 flex items-baseline gap-2"><span className="font-display text-3xl font-black text-pop-orange">{lowStock.length}</span><span className="text-xs font-bold">{lowStock.length === 1 ? 'Item no nível de alerta' : 'Itens no nível de alerta'}</span></div><p className="metric-footer">{lowStock.length ? `Reabastecer: ${lowStock.map(i => i.nome).join(', ')}` : 'Todos os ingredientes em dia.'}</p></div>
        <div className="pop-panel p-5"><div className="flex justify-between gap-2"><span className="metric-tab bg-gray-100">Valor em Despensa</span><Banknote size={22} className="shrink-0 text-ink/60" aria-hidden="true" /></div><p className="mt-3 font-display text-3xl font-black">{formatCurrency(stockValue)}</p><p className="metric-footer">Quantidade atual × custo unitário</p></div>
        <div className="pop-panel p-5"><div className="flex justify-between gap-2"><span className="metric-tab bg-[#E0F2FE] text-[#075985]">Logística de Compras</span><Truck size={22} className="shrink-0 text-ink/60" aria-hidden="true" /></div><h4 className="mt-3 text-sm font-extrabold">Nenhuma entrega cadastrada</h4><p className="text-xs text-ink/60 mt-2">Compras e entregas de fornecedores</p><p className="metric-footer">{plural(insumos.length, 'ingrediente ou material', 'ingredientes e materiais')} no estoque</p></div>
      </section>
      <div className="pop-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm font-semibold">
            <thead><tr><th scope="col" className="p-4">Ingrediente / Material</th>{['Qtd Atual', 'Alerta Mínimo', 'Custo Unitário', 'Status', 'Ações'].map(label => <th scope="col" key={label} className="p-4 text-center">{label}</th>)}</tr></thead>
            <tbody><AnimatePresence initial={false}>
              {insumos.map(insumo => {
                const isLow = insumo.quantidade <= insumo.alertaBaixo;
                return <MotionItem as="tr" layout key={insumo.id} className={isLow ? 'bg-[#FFF5F5]' : ''}>
                  <td className="p-4"><div className="flex items-center gap-3"><Wheat size={24} className="shrink-0 text-ink/60" aria-hidden="true" /><p className={`font-bold ${isLow ? 'text-[#B33E2A]' : ''}`}>{insumo.nome}</p></div></td>
                  <td className={`p-4 text-center font-black ${isLow ? 'text-[#B33E2A]' : ''}`}>{formatQuantity(insumo.quantidade, stockUnit(insumo))}</td>
                  <td className="p-4 text-center text-xs whitespace-nowrap">Avisar em {formatQuantity(insumo.alertaBaixo, stockUnit(insumo))}</td>
                  <td className="p-4 text-center whitespace-nowrap"><p>{formatUnitCost(unitCost(insumo))}/{stockUnit(insumo)}</p>{insumo.quantidadeEmbalagem && <p className="text-[10px] text-ink/60 mt-1">{formatQuantity(insumo.quantidadeEmbalagem, stockUnit(insumo))} por {formatCurrency(insumo.precoEmbalagem)}</p>}</td>
                  <td className="p-4 text-center"><span className={`pop-badge inline-flex items-center gap-1.5 px-2.5 py-1 text-xs ${isLow ? 'bg-pop-orange text-white' : 'bg-[#48BB78]/20 text-[#1E7E34]'}`}>{isLow ? <AlertTriangle size={12} /> : <Check size={12} />}{isLow ? 'Baixo' : 'Ok'}</span></td>
                  <td className="p-4 text-center"><button aria-label={`Registrar entrada de ${insumo.nome}`} onClick={() => onEntry(insumo.id)} className={`px-3 py-1 border-[2.5px] border-ink rounded-lg text-xs font-bold whitespace-nowrap ${isLow ? 'bg-pop-orange text-white shadow-pop-sm' : 'bg-white hover:bg-surface'}`}>+ Entrada</button><button aria-label={`Excluir insumo ${insumo.nome}`} onClick={() => onDelete(insumo.id)} className="ml-2 px-3 py-1 border-[2.5px] border-ink rounded-lg text-xs font-bold bg-white text-[#B33E2A] hover:bg-surface">Excluir</button></td>
                </MotionItem>;
              })}
              {insumos.length === 0 && <tr><td colSpan={6} className="p-8 text-center">Nenhum ingrediente cadastrado.</td></tr>}
            </AnimatePresence></tbody>
          </table>
        </div>
      </div>
      {entradas.length > 0 && <section className="pop-panel overflow-hidden">
        <h3 className="p-4 bg-surface border-b-[2.5px] border-ink text-lg font-bold"><BoxIcon size={24} /> Últimas Entradas</h3>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th scope="col" className="p-4">Data</th><th scope="col" className="p-4">Insumo</th><th scope="col" className="p-4">Quantidade</th><th scope="col" className="p-4">Valor da Entrada</th><th scope="col" className="p-4">Ações</th></tr></thead><tbody>{entradas.slice(-5).reverse().map(entry => <tr key={entry.id}><td className="p-4 whitespace-nowrap">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(entry.data))}</td><td className="p-4">{entry.nome}</td><td className="p-4">{formatQuantity(entry.quantidade, entry.unidade || 'un')}</td><td className="p-4 whitespace-nowrap">{formatCurrency(entry.valorTotal ?? entry.quantidade * entry.custo)}</td><td className="p-4">{latest.has(entry.id) && <button aria-label={`Estornar entrada de ${entry.nome}`} onClick={() => onReverseEntry(entry.id)} className="px-3 py-1 border-[2.5px] border-ink rounded-lg text-xs font-bold bg-white hover:bg-surface">Estornar</button>}</td></tr>)}</tbody></table></div>
      </section>}
    </div>
  );
}
