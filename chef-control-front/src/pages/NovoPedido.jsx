import BoxIcon from '../components/ui/BoxIcon';
import { useEffect, useRef, useState } from 'react';
import { CakeSlice, Check, CreditCard, User, Truck } from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/helpers';
import { emptyOrderDraft, getOrderTotals, restoreOrderDraft, NEW_ORDER_DRAFT_KEY } from '../utils/newOrder';
import './NovoPedido.css';
import { checkOrderStock } from '../utils/inventory';
import { formatQuantity } from '../utils/units';
import { AnimatePresence } from 'motion/react';
import { MotionItem, Reveal } from '../components/ui/Motion';
import DecimalInput from '../components/ui/DecimalInput';
import { isValidPhone, PHONE_ERROR } from '../utils/validators';
import { plural } from '../utils/helpers';

const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function NovoPedido({ produtos, insumos, pedidos, onSave, onCancel, showToast }) {
  const [draft, setDraft] = useState(() => {
    try { return restoreOrderDraft(JSON.parse(localStorage.getItem(NEW_ORDER_DRAFT_KEY))); }
    catch { return emptyOrderDraft(); }
  });
  const [search, setSearch] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const clientInput = useRef(null);
  const productsSection = useRef(null);
  const submitting = useRef(false);
  const totals = getOrderTotals(produtos, draft);
  const stockCheck = checkOrderStock(totals.items, produtos, insumos);
  const clients = [...new Set(pedidos.map(p => p.cliente))];
  const selected = totals.items.filter(p => normalize(p.nome).includes(normalize(search)));
  const catalog = produtos.filter(p => !draft.quantidades[p.id] && normalize(p.nome).includes(normalize(search)));
  const update = (field, value) => { setDraft(prev => ({ ...prev, [field]: value })); setError(''); };
  const quantity = (id, value) => {
    setDraft(prev => ({ ...prev, quantidades: { ...prev.quantidades, [id]: Math.min(999, Math.max(0, value)) } }));
    setError('');
  };
  // Salva sozinho para que trocar de tela não apague o que foi preenchido.
  useEffect(() => {
    try {
      const value = JSON.stringify(draft);
      if (value === JSON.stringify(emptyOrderDraft())) localStorage.removeItem(NEW_ORDER_DRAFT_KEY);
      else localStorage.setItem(NEW_ORDER_DRAFT_KEY, value);
    } catch { /* O botão de rascunho informa a falha. */ }
  }, [draft]);
  const saveDraft = () => {
    try { localStorage.setItem(NEW_ORDER_DRAFT_KEY, JSON.stringify(draft)); showToast('Rascunho salvo neste computador.'); }
    catch { setError('Não foi possível salvar o rascunho neste computador.'); }
  };
  const discardDraft = () => { setDraft(emptyOrderDraft()); setError(''); showToast('Rascunho descartado.'); };
  const [today] = useState(() => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); });
  const submit = async event => {
    event.preventDefault();
    if (submitting.current) return;
    if (!draft.cliente.trim()) { setError('Informe o nome do cliente.'); clientInput.current?.focus(); return; }
    if (!totals.items.length) { setError('Adicione pelo menos um doce ao pedido.'); productsSection.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); return; }
    if (!draft.entrega || !Number.isFinite(new Date(draft.entrega).getTime())) { setError('Informe uma data e um horário válidos.'); return; }
    if (draft.entrega.slice(0, 10) < today) { setError('A data de retirada não pode estar no passado.'); return; }
    if (!isValidPhone(draft.telefone)) { setError(PHONE_ERROR); return; }
    if (totals.discount > totals.subtotal + totals.fee) { setError('O desconto não pode superar o valor do pedido.'); return; }
    submitting.current = true;
    setPending(true);
    try { await onSave({
      cliente: draft.cliente.trim(), telefone: draft.telefone.trim(),
      dataEntrega: draft.entrega.slice(0, 10), horarioEntrega: draft.entrega.slice(11, 16),
      itens: totals.items.map(p => `${p.quantidade}x ${p.nome}`).join(', '),
      produtos: totals.items.map(p => ({ id: p.id, nome: p.nome, quantidade: p.quantidade, precoVenda: p.precoVenda })),
      total: totals.total, taxa: totals.fee, desconto: totals.discount,
      observacoes: draft.observacoes.trim(), pagamento: draft.pagamento, sinalPrevisto: totals.deposit,
      status: 'pendente'
    }); } catch (err) { submitting.current = false; setPending(false); setError(err.message); return; }
    try { localStorage.removeItem(NEW_ORDER_DRAFT_KEY); } catch { /* Pedido já foi criado. */ }
  };
  const steps = [
    { title: 'Cliente & Contato', icon: <User size={20} aria-hidden="true" />, complete: !!draft.cliente.trim() },
    { title: 'Doces & Quantidade', icon: <CakeSlice size={20} aria-hidden="true" />, complete: totals.items.length > 0 },
    { title: 'Entrega & Horário', icon: <Truck size={20} aria-hidden="true" />, complete: !!draft.entrega },
    { title: 'Pagamento', icon: <CreditCard size={20} aria-hidden="true" />, complete: !!draft.cliente.trim() && totals.items.length > 0 && !!draft.entrega }
  ];
  const activeStep = steps.findIndex(step => !step.complete);
  return (
    <form className="new-order max-w-7xl mx-auto space-y-8 pb-4" onSubmit={submit} aria-busy={pending}>
      <section>
        <button type="button" onClick={onCancel} className="text-sm font-semibold mb-4">← Voltar para Pedidos</button>
        <div><span className="order-outline order-shadow inline-block bg-[#FDC827] px-3.5 py-1 rounded-full text-xs order-heading font-bold mb-3">Novo Pedido de Encomenda</span></div>
        <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold">Montar Pedido</h2><span className="hidden xl:inline-block order-outline order-shadow bg-white rounded-2xl px-3 py-1.5 text-xs font-bold">Modo Pedido Rápido</span></div>
        <p className="text-gray-700 text-sm font-semibold mt-2">Selecione o cliente, escolha os doces artesanais e defina a data da fornada!</p>
      </section>
      <nav aria-label="Progresso do formulário" className="order-panel p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {steps.map((step, index) => <div key={step.title} aria-current={index === activeStep ? 'step' : undefined} className={`order-outline flex items-center gap-3 p-2.5 rounded-2xl ${index === activeStep ? 'bg-[#FF5E1E] text-white order-shadow' : step.complete ? 'bg-[#FFFDF5]' : 'bg-gray-50 text-gray-500'}`}><span className="order-outline order-shadow w-10 h-10 shrink-0 rounded-xl bg-[#FDC827] text-[#1E1B18] flex items-center justify-center order-heading font-bold">{step.complete ? <Check size={20} aria-hidden="true" /> : step.icon}</span><div><span className="text-[10px] uppercase font-bold block">{step.complete ? 'Preenchido' : index === activeStep ? 'Em edição' : `Passo 0${index + 1}`}</span><span className="order-heading font-semibold text-sm">{index + 1}. {step.title}</span></div></div>)}
      </nav>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-8 space-y-8">
          <section className="order-panel p-5 sm:p-6">
            <div className="order-section-title"><h3 className="text-xl font-bold">Dados do Cliente & Entrega</h3><button type="button" className="order-button bg-[#FFFDF5] px-3 py-1.5 text-xs" onClick={() => { update('cliente', ''); update('telefone', ''); clientInput.current?.focus(); }}>Novo Cliente</button></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label htmlFor="order-client">Cliente *</label><input ref={clientInput} id="order-client" className="order-field" list="order-clients" required maxLength={120} placeholder="Selecione ou digite o nome" value={draft.cliente} onChange={e => update('cliente', e.target.value)} /><datalist id="order-clients">{clients.map(name => <option key={name} value={name} />)}</datalist></div>
              <div><label htmlFor="order-delivery">Data e Hora da Retirada *</label><input id="order-delivery" type="datetime-local" min={`${today}T00:00`} className="order-field" required value={draft.entrega} onChange={e => update('entrega', e.target.value)} /></div>
              <div><label htmlFor="order-phone">Telefone de Contato</label><input id="order-phone" type="tel" autoComplete="tel" className="order-field" maxLength={30} placeholder="(85) 98765-4321" value={draft.telefone} onChange={e => update('telefone', e.target.value)} /></div>
            </div>
          </section>
          <section ref={productsSection} className="order-panel p-5 sm:p-6 space-y-5">
            <div className="order-section-title"><div><span className="order-outline order-shadow bg-[#FDC827] px-3 py-0.5 rounded-full text-xs order-heading font-bold">Escolha os Produtos da Vitrine</span><h3 className="text-2xl font-bold mt-3">Itens Selecionados no Pedido</h3></div><div className="w-full sm:w-64"><label htmlFor="order-search" className="sr-only">Buscar doces</label><input id="order-search" className="order-field" placeholder="Buscar doce..." value={search} onChange={e => { setSearch(e.target.value); setCatalogOpen(true); }} /></div></div>
            <AnimatePresence initial={false}>{selected.map(item => <MotionItem as="article" layout key={item.id} className="order-outline order-shadow bg-[#FFFDF5] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0"><span className="order-outline order-shadow w-14 h-14 shrink-0 bg-amber-100 rounded-2xl flex items-center justify-center text-3xl"><CakeSlice size={24} aria-hidden="true" /></span><div><h4 className="font-bold text-base">{item.nome}</h4><p className="text-xs text-gray-600">Receita artesanal da sua vitrine</p><p className="text-[#C73F0C] order-heading font-bold text-sm mt-1">{formatCurrency(item.precoVenda)} <span className="text-gray-500 text-xs">/ {item.nome.startsWith('Cento') ? 'cento' : 'unidade'}</span></p></div></div>
              <div className="flex flex-wrap items-center justify-between gap-4 w-full sm:w-auto"><div className="order-outline order-shadow bg-white rounded-2xl p-1 flex items-center gap-2"><button type="button" aria-label={`Diminuir quantidade de ${item.nome}`} className="order-outline w-8 h-8 bg-gray-100 rounded-xl font-bold" onClick={() => quantity(item.id, item.quantidade - 1)}>−</button><span className="order-heading font-bold min-w-6 text-center">{item.quantidade}</span><button type="button" disabled={item.quantidade >= 999} aria-label={`Aumentar quantidade de ${item.nome}`} className="order-outline w-8 h-8 bg-[#FDC827] rounded-xl font-bold" onClick={() => quantity(item.id, item.quantidade + 1)}>+</button></div><div className="text-right"><span className="block text-[10px] text-gray-500 uppercase font-bold">Subtotal</span><span className="order-heading font-bold">{formatCurrency(item.subtotal)}</span></div></div>
            </MotionItem>)}</AnimatePresence>
            {selected.length === 0 && <p className="text-sm text-gray-600 py-3">{totals.items.length ? 'Nenhum item selecionado corresponde à busca.' : 'Adicione os doces da vitrine para começar seu pedido.'}</p>}
            <button type="button" aria-expanded={catalogOpen} aria-controls="order-catalog" className="w-full py-3.5 rounded-2xl border-2 border-dashed border-[#1E1B18] bg-[#FFFDF5] hover:bg-[#FFF4D0] font-bold text-sm" onClick={() => setCatalogOpen(!catalogOpen)}>{catalogOpen ? 'Fechar vitrine' : '+ Adicionar Outro Doce da Vitrine'}</button>
            <Reveal open={catalogOpen} className="space-y-3" id="order-catalog">{catalog.map(prod => <div key={prod.id} className="order-outline rounded-2xl bg-white p-3 flex flex-wrap justify-between items-center gap-3"><div><p className="order-heading font-bold">{prod.nome}</p><p className="text-xs text-gray-600">{formatCurrency(prod.precoVenda)}</p></div><button type="button" className="order-button bg-[#FDC827] px-3 py-1.5 text-sm" onClick={() => quantity(prod.id, 1)}>+ Adicionar</button></div>)}{catalog.length === 0 && <p className="text-xs text-gray-600">Nenhum outro doce disponível para essa busca.</p>}</Reveal>
            <div><label htmlFor="order-notes">Observações e Personalizações do Chef</label><textarea id="order-notes" className="order-field" rows={3} maxLength={2000} placeholder="Mensagem no bolo, embalagem especial, preferências do cliente..." value={draft.observacoes} onChange={e => update('observacoes', e.target.value)} /></div>
          </section>
        </div>
        <aside className="xl:col-span-4 order-panel p-5 sm:p-6 space-y-5 xl:sticky xl:top-0">
          <div className="order-section-title"><h3 className="text-xl font-bold">Comanda do Pedido</h3><span className="order-outline bg-[#FFF4D0] rounded-full px-2.5 py-1 text-xs font-bold">{plural(totals.count, 'item', 'itens')}</span></div>
          <div className="space-y-3 border-b-2 border-dashed border-gray-200 pb-4">{totals.items.map(item => <div key={item.id} className="flex justify-between gap-3 text-xs font-bold"><span>{item.quantidade}x {item.nome}</span><span className="order-heading whitespace-nowrap">{formatCurrency(item.subtotal)}</span></div>)}{!totals.items.length && <p className="text-xs text-gray-500">Seus doces aparecerão aqui.</p>}</div>
          <p className="flex justify-between gap-2 text-sm font-semibold"><span>Subtotal dos Doces:</span><span className="order-heading font-bold">{formatCurrency(totals.subtotal)}</span></p>
          <div><label htmlFor="order-fee">Taxa de Embalagem & Entrega (R$)</label><DecimalInput id="order-fee" min="0" max="100000" required className="order-field" value={draft.taxa} onValueChange={value => update('taxa', value)} /></div>
          <div><label htmlFor="order-discount">Desconto (R$)</label><DecimalInput id="order-discount" min="0" max="100000" required className="order-field" value={draft.desconto} onValueChange={value => update('desconto', value)} /></div>
          <div className="order-outline order-shadow bg-[#FFFDF5] p-4 rounded-2xl"><span className="block text-xs uppercase font-bold text-gray-500">Total Previsto da Encomenda</span><p className="order-heading text-4xl font-bold text-[#C73F0C] mt-1 break-words">{formatCurrency(totals.total)}</p></div>
          <div><label htmlFor="order-payment">Forma de Pagamento</label><select id="order-payment" className="order-field" value={draft.pagamento} onChange={e => update('pagamento', e.target.value)}><option value="pix">Pix</option><option value="dinheiro">Dinheiro</option><option value="cartao">Cartão</option><option value="transferencia">Transferência</option></select></div>
          <div><label htmlFor="order-deposit">Sinal Previsto (%)</label><DecimalInput id="order-deposit" min="0" max="100" required className="order-field" value={draft.sinal} onValueChange={value => update('sinal', value)} /><p className="text-xs text-gray-600 mt-2">Sinal: <strong>{formatCurrency(totals.deposit)}</strong></p></div>
          <div className="order-outline bg-[#FFFDF5] rounded-2xl p-3 flex gap-3"><CakeSlice size={24} className="shrink-0" aria-hidden="true" /><div><p className="order-heading font-bold text-sm">Produção Artesanal</p><p className="text-xs text-gray-600">As personalizações ficam registradas no pedido.</p></div></div>
        </aside>
      </div>
      <Reveal open={totals.items.length > 0} as="section" aria-live="polite" className={`order-outline rounded-2xl p-4 text-sm ${stockCheck.canSave ? 'bg-green-50' : 'bg-red-50'}`}>
        <h3 className="font-bold text-lg">{stockCheck.canSave ? 'Insumos disponíveis' : 'Atenção aos insumos'}</h3>
        {stockCheck.errors.map(message => <p key={message} className="mt-2 text-red-800">{message}</p>)}
        {stockCheck.shortages.map(item => <p key={item.insumoId} className="mt-2 text-red-800"><strong>{item.nome}</strong>: necessário {formatQuantity(item.necessario, item.unidade)}, disponível {formatQuantity(item.disponivel, item.unidade)}. Faltam <strong>{formatQuantity(item.falta, item.unidade)}</strong>.</p>)}
        {stockCheck.canSave && <p className="mt-1 text-green-800">Ao finalizar, o estoque será reduzido conforme os ingredientes e as quantidades do pedido.</p>}
      </Reveal>
      <Reveal open={!!error} as="p" role="alert" className="order-outline rounded-2xl p-4 bg-red-50 text-red-800 font-bold text-sm">{error}</Reveal>
      <footer className="order-actions flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm"><p className="order-heading font-bold"><BoxIcon size={22} /> {draft.cliente.trim() || 'Selecione o cliente'} • {plural(totals.count, 'item selecionado', 'itens selecionados')}</p><p className="text-xs text-gray-600 mt-1">{draft.entrega ? `Retirada: ${formatDate(draft.entrega.slice(0, 10))} às ${draft.entrega.slice(11, 16)}` : 'Defina a data e o horário da retirada'}</p></div>
        <div className="flex flex-wrap gap-3"><button type="button" onClick={discardDraft} className="order-button bg-white px-4 py-3 text-sm">Descartar Rascunho</button><button type="button" onClick={saveDraft} className="order-button bg-[#FFFDF5] px-4 py-3 text-sm">Salvar como Rascunho</button><button type="submit" disabled={pending} className="order-button bg-[#FF5E1E] hover:bg-[#E0480C] text-white px-5 py-3 font-bold">{pending ? 'Finalizando…' : 'Finalizar Pedido'} <span className="inline-block text-xs bg-white/20 rounded-lg px-2 py-0.5">{formatCurrency(totals.total)}</span></button></div>
      </footer>
    </form>
  );
}

