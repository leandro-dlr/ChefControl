import { AnimatePresence } from 'motion/react';
import { MotionItem } from '../components/ui/Motion';
import { CakeSlice, Plus, Scale, TrendingUp } from 'lucide-react';
import { formatCurrency, plural } from '../utils/helpers';
import { DEFAULT_MARKUP_PERCENT, formatMarkup, suggestedPrice } from '../utils/pricing';

export default function Produtos({ produtos, markupPercent = DEFAULT_MARKUP_PERCENT, onAddRecipe, onEditRecipe, onViewRecipe, onDeleteRecipe }) {
  const margin = p => p.precoVenda > 0 ? (p.precoVenda - p.custoCalculado) / p.precoVenda * 100 : 0;
  const averageMargin = produtos.length ? produtos.reduce((sum, p) => sum + margin(p), 0) / produtos.length : 0;
  const averageCost = produtos.length ? produtos.reduce((sum, p) => sum + p.custoCalculado, 0) / produtos.length : 0;
  const mostProfitable = produtos.filter(p => margin(p) > 0).reduce((best, p) => !best || margin(p) > margin(best) ? p : best, null);
  const bestSeller = produtos.reduce((best, p) => !best || p.vendasMes > best.vendasMes ? p : best, null);
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-3">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div><h2 className="page-title">Ficha Técnica & Precificação</h2><p className="text-ink/70 text-sm mt-1">Calcule o custo exato e a margem de lucro de cada doce artesanal.</p></div>
        <button onClick={onAddRecipe} className="pop-button self-start bg-banana hover:bg-surface px-5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2"><Plus size={16} />Adicionar Receita</button>
      </div>
      <section aria-label="Resumo dos produtos" className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="pop-panel p-4 flex justify-between gap-3 items-center"><div><p className="summary-label">Margem Média Confeitaria</p><p className="font-display text-2xl font-black mt-2">{averageMargin.toFixed(1).replace('.', ',')}%</p></div><TrendingUp size={28} className="shrink-0 text-ink/60" aria-hidden="true" /></div>
        <div className="pop-panel p-4 flex justify-between gap-3 items-center"><div><p className="summary-label">Doce Mais Rentável</p><p className="text-sm font-black mt-2">{mostProfitable?.nome ?? (produtos.length ? 'Nenhum com lucro' : 'Nenhum produto')}</p>{mostProfitable && <span className="pop-badge inline-block text-xs bg-banana px-2 py-0.5 mt-2">{margin(mostProfitable).toFixed(1).replace('.', ',')}%</span>}</div><CakeSlice size={28} className="shrink-0 text-ink/60" aria-hidden="true" /></div>
        <div className="pop-panel p-4 flex justify-between gap-3 items-center"><div><p className="summary-label">Média de Custo / Receita</p><p className="font-display text-2xl font-black mt-2">{formatCurrency(averageCost)}</p></div><Scale size={28} className="shrink-0 text-ink/60" aria-hidden="true" /></div>
      </section>
      <div className="space-y-6">
        <AnimatePresence initial={false}>{produtos.map(prod => {
          const lucro = prod.precoVenda - prod.custoCalculado;
          const suggestion = suggestedPrice(prod.custoCalculado, markupPercent);
          const isCoconut = /beijinho|coco/i.test(prod.nome);
          return (
            <MotionItem as="article" layout key={prod.id} className="pop-panel overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              <div className={`lg:col-span-5 p-8 min-h-52 flex flex-col justify-center items-center text-center text-white ${isCoconut ? 'bg-[#C69C6D] !text-ink' : 'bg-[#3B1F13]'}`}>
                <CakeSlice size={36} strokeWidth={1.5} className="mb-3" aria-hidden="true" />
                <h3 className="text-3xl font-black">{prod.nome.replace(/^Cento de /, '').replace(/ Tradicional$/, '')}</h3>
                <span className="mt-3 px-3 py-1 bg-white/20 rounded-full text-xs font-bold border border-current/40">{prod.nome.startsWith('Cento') ? 'CENTO TRADICIONAL • 100 UN' : 'RECEITA ARTESANAL'}</span>
              </div>
              <div className="lg:col-span-7 p-6 flex flex-col justify-between min-w-0">
                <div><div className="flex flex-wrap justify-between items-start gap-3"><h4 className="font-extrabold text-xl">{prod.nome}</h4>{bestSeller?.id === prod.id && prod.vendasMes > 0 && <span className="pop-badge px-2.5 py-0.5 bg-[#FFF2E8] text-xs text-[#B33E2A]">Mais Pedido</span>}</div><p className="text-xs text-ink/60 mt-2">{plural(prod.vendasMes, 'venda', 'vendas')} este mês</p></div>
                <div className="mt-4 p-4 bg-[#FAF6EF] rounded-2xl border-[2.5px] border-ink space-y-2 text-xs font-bold">
                  <div className="flex justify-between gap-3"><span className="text-ink/70">Custo Total (Insumos)</span><span className="text-[#B33E2A] whitespace-nowrap">-{formatCurrency(prod.custoCalculado)}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-ink/70">Preço de Venda</span><span className="whitespace-nowrap">{formatCurrency(prod.precoVenda)}</span></div>
                  <div className="pt-3 border-t border-dashed border-ink/25 flex flex-wrap justify-between items-center gap-2"><span className="font-black text-sm">{lucro < 0 ? 'Prejuízo' : 'Lucro Líquido'}</span><div className="flex flex-wrap items-center gap-2"><span className={`text-xl font-display font-black ${lucro < 0 ? 'text-[#B33E2A]' : 'text-[#1E7E34]'}`}>{formatCurrency(lucro)}</span><span className={`pop-badge px-2 py-0.5 text-[10px] ${lucro < 0 ? 'bg-pop-orange/20 text-[#B33E2A]' : 'bg-[#48BB78]/20 text-[#1E7E34]'}`}>Margem: {margin(prod).toFixed(1).replace('.', ',')}%</span></div></div>
                  <div className="pt-3 border-t border-dashed border-ink/25 space-y-1" aria-label="Preço sugerido do produto"><div className="flex flex-wrap justify-between gap-2"><span>Valor de venda sugerido</span><strong className="text-lg font-display">{suggestion === null ? '—' : formatCurrency(suggestion)}</strong></div><p className="text-ink/65 font-normal">{formatMarkup(markupPercent)}% de ganho sobre o custo dos ingredientes.</p></div>
                </div>
                <div className="flex flex-wrap gap-3 mt-4"><button onClick={() => onEditRecipe(prod.id)} className="flex-1 py-2.5 bg-[#FAF6EF] border-[2.5px] border-ink rounded-xl text-xs font-bold hover:bg-surface">Editar Receita</button><button onClick={() => onViewRecipe(prod.id)} className="px-5 py-2.5 bg-white border-[2.5px] border-ink rounded-xl text-xs font-bold hover:bg-surface">Ver Ficha</button><button aria-label={`Excluir receita ${prod.nome}`} onClick={() => onDeleteRecipe(prod.id)} className="px-4 py-2.5 bg-white border-[2.5px] border-ink rounded-xl text-xs font-bold text-[#B33E2A] hover:bg-surface">Excluir</button></div>
              </div>
            </MotionItem>
          );
        })}</AnimatePresence>
        {produtos.length === 0 && <p className="pop-panel p-8 text-center">Nenhuma receita cadastrada.</p>}
      </div>
    </div>
  );
}
