import BoxIcon from './components/ui/BoxIcon';
import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

// Importando Componentes Visuais
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import MobileNav from './components/layout/MobileNav';
import { AnimatedContent } from './components/ui/Motion';

// Importando Páginas
import Dashboard from './pages/Dashboard';
import FirstRun from './pages/FirstRun';
import Perfil from './pages/Perfil';
import Produtos from './pages/Produtos';
import Insumos from './pages/Insumos';
import NovoPedido from './pages/NovoPedido';
import FormDialog from './components/ui/FormDialog';
import EntradaForm from './components/EntradaForm';
import ReceitaForm from './components/ReceitaForm';
import ConfirmDelete from './components/ConfirmDelete';
import { request } from './utils/api';
import { formatCurrency } from './utils/helpers';
import { loadProfile, saveProfile } from './utils/profile';
import { formatQuantity, stockUnit } from './utils/units';
import { formatMarkup, suggestedPrice } from './utils/pricing';

const Pedidos = lazy(() => import('./pages/Pedidos'));

export default function App() {
  const [profile, setProfile] = useState(loadProfile);
  const configured = profile !== null;
  const [currentView, setCurrentView] = useState('dashboard');
  const [catalog, setCatalog] = useState({ insumos: [], produtos: [], pedidos: [], entradas: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const saving = useRef(false);
  useEffect(() => {
    if (!configured) return;
    const controller = new AbortController();
    request('/catalogo', { signal: controller.signal })
      .then(setCatalog)
      .catch(error => { if (error.name !== 'AbortError') setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [configured]);
  const mutate = async (path, method, body) => {
    if (saving.current) throw new Error('Aguarde a operação em andamento.');
    saving.current = true;
    try { const next = await request(path, { method, body }); setCatalog(next); }
    finally { saving.current = false; }
  };
  const insumos = catalog.insumos;
  const produtos = catalog.produtos;
  const [dialog, setDialog] = useState(null);
  const pedidos = catalog.pedidos;
  const triggerToast = (msg) => toast(msg);
  const handleSaveProfile = draft => {
    const next = saveProfile(draft);
    setProfile(next);
    triggerToast(configured ? 'Perfil atualizado neste dispositivo!' : 'Configuração salva neste dispositivo!');
    return next;
  };

  const handleChangeStatus = async (id, status) => {
    try { await mutate('/pedidos/' + id + '/status', 'PATCH', { status }); triggerToast('Status atualizado!'); }
    catch (error) { toast.error(error.message); }
  };

  const handleCreateOrder = async order => {
    await mutate('/pedidos', 'POST', order);
    setCurrentView('pedidos');
    triggerToast('Pedido criado e baixa de insumos registrada!');
  };

  const openNewOrder = () => setCurrentView('novo-pedido');
  const navView = currentView === 'novo-pedido' ? 'pedidos' : currentView;

  const closeDialog = () => setDialog(null);
  const selectedRecipe = produtos.find(p => p.id === dialog?.id);
  const selectedSuggestion = selectedRecipe ? suggestedPrice(selectedRecipe.custoCalculado, profile.markupPercent) : null;
  const handleStockEntry = async entry => {
    await mutate('/entradas', 'POST', entry);
    closeDialog();
    triggerToast('Entrada registrada e estoque atualizado!');
  };
  const handleSaveRecipe = async recipe => {
    const id = dialog?.id;
    await mutate(id ? '/produtos/' + id : '/produtos', id ? 'PUT' : 'POST', recipe);
    closeDialog();
    triggerToast('Receita salva!');
  };

  const askDelete = (target, id) => setDialog({ type: 'excluir', target, id });
  const deletion = () => {
    const { target, id } = dialog;
    if (target === 'pedido') {
      const order = pedidos.find(p => p.id === id);
      return { title: 'Excluir Pedido', path: `/pedidos/${id}`, done: 'Pedido excluído.', stockOption: { initial: order?.status === 'pendente' },
        message: `O pedido #${id} de ${order?.cliente} será apagado. Esta ação não pode ser desfeita.` };
    }
    if (target === 'receita') return { title: 'Excluir Receita', path: `/produtos/${id}`, done: 'Receita excluída.',
      message: `A receita “${produtos.find(p => p.id === id)?.nome}” será apagada. Esta ação não pode ser desfeita.` };
    if (target === 'insumo') return { title: 'Excluir Insumo', path: `/insumos/${id}`, done: 'Insumo excluído.',
      message: `O insumo “${insumos.find(i => i.id === id)?.nome}” e o histórico de entradas dele serão apagados. Esta ação não pode ser desfeita.` };
    const entry = catalog.entradas.find(e => e.id === id);
    return { title: 'Estornar Entrada', path: `/entradas/${id}`, done: 'Entrada estornada.', confirmLabel: 'Estornar',
      message: `A entrada de ${formatQuantity(entry?.quantidade ?? 0, entry?.unidade || 'un')} de “${entry?.nome}” sairá do estoque.` };
  };
  const handleDelete = async (path, done) => {
    await mutate(path, 'DELETE');
    closeDialog();
    triggerToast(done);
  };

  if (!configured) return <AnimatedContent value="setup"><FirstRun onComplete={handleSaveProfile} /></AnimatedContent>;

  if (loading || loadError) return <AnimatedContent value="loading"><main className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 bg-surface">
    <p role={loadError ? 'alert' : 'status'}>{loadError || 'Carregando dados da confeitaria...'}</p>
    {loadError && <button className="pop-button bg-banana p-3 rounded-xl" onClick={() => window.location.reload()}>Tentar novamente</button>}
  </main></AnimatedContent>;

  return (
    <AnimatedContent value="app">
    <div className="app-background flex h-dvh overflow-hidden font-sans text-ink">
      
      <Sidebar profile={profile} currentView={navView} setCurrentView={setCurrentView} pendingOrders={pedidos.filter(p => p.status === 'pendente' || p.status === 'producao').length} lowStockItems={insumos.filter(i => i.quantidade <= i.alertaBaixo).length} />

      <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden relative">
        <Topbar setCurrentView={setCurrentView} currentView={currentView} onNewOrder={openNewOrder} lowStockItems={insumos.filter(i => i.quantidade <= i.alertaBaixo).length} />

        <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-8">
          <AnimatedContent value={currentView}>
          <Suspense fallback={<p role="status" className="text-sm text-ink/70">Carregando pedidos…</p>}>
          {currentView === 'perfil' && <Perfil profile={profile} onSave={handleSaveProfile} showToast={triggerToast} />}
          {currentView === 'dashboard' && <Dashboard profile={profile} pedidos={pedidos} insumos={insumos} setCurrentView={setCurrentView} />}
          {currentView === 'pedidos' && <Pedidos pedidos={pedidos} changeStatus={handleChangeStatus} onNewOrder={openNewOrder} onDelete={id => askDelete('pedido', id)} />}
          {currentView === 'novo-pedido' && <NovoPedido produtos={produtos} insumos={insumos} pedidos={pedidos} onSave={handleCreateOrder} onCancel={() => setCurrentView('pedidos')} showToast={triggerToast} />}
          {currentView === 'produtos' && <Produtos produtos={produtos} markupPercent={profile.markupPercent} onAddRecipe={() => setDialog({ type: 'receita' })} onEditRecipe={id => setDialog({ type: 'receita', id })} onViewRecipe={id => setDialog({ type: 'ficha', id })} onDeleteRecipe={id => askDelete('receita', id)} />}
          {currentView === 'insumos' && <Insumos insumos={insumos} entradas={catalog.entradas ?? []} onEntry={id => setDialog({ type: 'entrada', id })} onDelete={id => askDelete('insumo', id)} onReverseEntry={id => askDelete('entrada', id)} />}
          </Suspense>
          </AnimatedContent>
        </div>

        <MobileNav currentView={navView} setCurrentView={setCurrentView} />
      </main>

      <AnimatePresence>
      {dialog && <FormDialog title={dialog.type === 'excluir' ? deletion().title : dialog.type === 'entrada' ? <><BoxIcon size={26} /> Registrar Entrada</> : dialog.type === 'ficha' ? 'Ficha Técnica' : dialog.id ? 'Editar Receita' : 'Adicionar Receita'} onClose={closeDialog}>
        {dialog.type === 'excluir' && <ConfirmDelete {...deletion()} onConfirm={handleDelete} onCancel={closeDialog} />}
        {dialog.type === 'entrada' && <EntradaForm insumos={insumos} selectedId={dialog.id} onSave={handleStockEntry} onCancel={closeDialog} />}
        {dialog.type === 'receita' && <ReceitaForm produto={selectedRecipe} insumos={insumos} markupPercent={profile.markupPercent} onSave={handleSaveRecipe} onCancel={closeDialog} />}
        {dialog.type === 'ficha' && selectedRecipe && <div className="space-y-4">
          <h3 className="text-xl font-extrabold">{selectedRecipe.nome}</h3>
          <div className="bg-surface p-4 border-2 border-ink rounded-xl text-sm space-y-2"><p>Custo: <strong>{formatCurrency(selectedRecipe.custoCalculado)}</strong></p><p>Preço de venda: <strong>{formatCurrency(selectedRecipe.precoVenda)}</strong></p><p className={selectedRecipe.precoVenda < selectedRecipe.custoCalculado ? 'text-[#B33E2A]' : ''}>{selectedRecipe.precoVenda < selectedRecipe.custoCalculado ? 'Prejuízo' : 'Lucro'}: <strong>{formatCurrency(selectedRecipe.precoVenda - selectedRecipe.custoCalculado)}</strong></p><p>Valor de venda sugerido: <strong>{selectedSuggestion === null ? '—' : formatCurrency(selectedSuggestion)}</strong></p><p className="text-xs text-ink/65">{formatMarkup(profile.markupPercent)}% de ganho sobre o custo dos ingredientes.</p></div>
          <h4 className="font-bold">Ingredientes</h4>
          {selectedRecipe.ingredientes?.length ? <ul className="space-y-2 text-sm">{selectedRecipe.ingredientes.map((item, index) => <li key={index}>{formatQuantity(item.quantidade, item.unidade || stockUnit(insumos.find(i => i.id === item.insumoId)))} de {insumos.find(i => i.id === item.insumoId)?.nome}</li>)}</ul> : <p className="text-sm text-ink/70">Custo informado manualmente; ingredientes ainda não cadastrados.</p>}
          <h4 className="font-bold">Modo de preparo</h4><p className="whitespace-pre-wrap text-sm text-ink/80">{selectedRecipe.preparo || 'Modo de preparo ainda não informado.'}</p>
          <button onClick={() => setDialog({ type: 'receita', id: selectedRecipe.id })} className="pop-button bg-banana px-4 py-2 rounded-xl">Editar Receita</button>
        </div>}
      </FormDialog>}
      </AnimatePresence>
    </div>
    </AnimatedContent>
  );
}
