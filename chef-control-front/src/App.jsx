import BoxIcon from './components/ui/BoxIcon';
import React, { useEffect, useRef, useState } from 'react';

// Importando Componentes Visuais
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import MobileNav from './components/layout/MobileNav';
import Toast from './components/ui/Toast';

// Importando Páginas
import Dashboard from './pages/Dashboard';
import Auth from './pages/Auth';
import Perfil from './pages/Perfil';
import Pedidos from './pages/Pedidos';
import Produtos from './pages/Produtos';
import Insumos from './pages/Insumos';
import NovoPedido from './pages/NovoPedido';
import FormDialog from './components/ui/FormDialog';
import EntradaForm from './components/EntradaForm';
import ReceitaForm from './components/ReceitaForm';
import { request } from './utils/api';
import { formatCurrency } from './utils/helpers';

export default function App() {
  const [entered, setEntered] = useState(false);
  const [currentView, setCurrentView] = useState('dashboard');
  const [catalog, setCatalog] = useState({ insumos: [], produtos: [], pedidos: [], entradas: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const saving = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    request('/catalogo', { signal: controller.signal })
      .then(setCatalog)
      .catch(error => { if (error.name !== 'AbortError') setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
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
  const [toast, setToast] = useState({ show: false, message: '' });

  const triggerToast = (msg) => {
    setToast({ show: true, message: msg });
    setTimeout(() => setToast({ show: false, message: '' }), 3000);
  };

  const handleChangeStatus = async (id, status) => {
    try { await mutate('/pedidos/' + id + '/status', 'PATCH', { status }); triggerToast('Status atualizado!'); }
    catch (error) { triggerToast(error.message); }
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

  if (!entered) return <Auth onEnter={() => setEntered(true)} />;

  if (loading || loadError) return <main className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 bg-surface">
    <p role={loadError ? 'alert' : 'status'}>{loadError || 'Carregando dados da confeitaria...'}</p>
    {loadError && <button className="pop-button bg-banana p-3 rounded-xl" onClick={() => window.location.reload()}>Tentar novamente</button>}
    <button onClick={() => setEntered(false)}>Voltar</button>
  </main>;

  return (
    <div className="app-background flex h-dvh overflow-hidden font-sans text-ink">
      
      <Sidebar currentView={navView} setCurrentView={setCurrentView} pendingOrders={pedidos.filter(p => p.status === 'pendente' || p.status === 'producao').length} lowStockItems={insumos.filter(i => i.quantidade <= i.alertaBaixo).length} />

      <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden relative">
        <Topbar onLogout={() => { setEntered(false); setCurrentView('dashboard'); setDialog(null); }} setCurrentView={setCurrentView} currentView={currentView} onNewOrder={openNewOrder} lowStockItems={insumos.filter(i => i.quantidade <= i.alertaBaixo).length} />

        <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-8">
          {currentView === 'perfil' && <Perfil showToast={triggerToast} />}
          {currentView === 'dashboard' && <Dashboard pedidos={pedidos} insumos={insumos} setCurrentView={setCurrentView} />}
          {currentView === 'pedidos' && <Pedidos pedidos={pedidos} changeStatus={handleChangeStatus} onNewOrder={openNewOrder} />}
          {currentView === 'novo-pedido' && <NovoPedido produtos={produtos} insumos={insumos} pedidos={pedidos} onSave={handleCreateOrder} onCancel={() => setCurrentView('pedidos')} showToast={triggerToast} />}
          {currentView === 'produtos' && <Produtos produtos={produtos} onAddRecipe={() => setDialog({ type: 'receita' })} onEditRecipe={id => setDialog({ type: 'receita', id })} onViewRecipe={id => setDialog({ type: 'ficha', id })} />}
          {currentView === 'insumos' && <Insumos insumos={insumos} entradas={catalog.entradas ?? []} onEntry={id => setDialog({ type: 'entrada', id })} />}
        </div>

        <MobileNav currentView={navView} setCurrentView={setCurrentView} />
      </main>

      <Toast toast={toast} setToast={setToast} />
      {dialog && <FormDialog title={dialog.type === 'entrada' ? <><BoxIcon size={26} /> Registrar Entrada</> : dialog.type === 'ficha' ? '📋 Ficha Técnica' : dialog.id ? '✏️ Editar Receita' : '🧁 Adicionar Receita'} onClose={closeDialog}>
        {dialog.type === 'entrada' && <EntradaForm insumos={insumos} selectedId={dialog.id} onSave={handleStockEntry} onCancel={closeDialog} />}
        {dialog.type === 'receita' && <ReceitaForm produto={selectedRecipe} insumos={insumos} onSave={handleSaveRecipe} onCancel={closeDialog} />}
        {dialog.type === 'ficha' && selectedRecipe && <div className="space-y-4">
          <h3 className="text-xl font-extrabold">{selectedRecipe.nome}</h3>
          <div className="bg-surface p-4 border-2 border-ink rounded-xl text-sm space-y-2"><p>Custo: <strong>{formatCurrency(selectedRecipe.custoCalculado)}</strong></p><p>Preço de venda: <strong>{formatCurrency(selectedRecipe.precoVenda)}</strong></p><p>Lucro: <strong>{formatCurrency(selectedRecipe.precoVenda - selectedRecipe.custoCalculado)}</strong></p></div>
          <h4 className="font-bold">Ingredientes</h4>
          {selectedRecipe.ingredientes?.length ? <ul className="space-y-2 text-sm">{selectedRecipe.ingredientes.map((item, index) => <li key={index}>{item.quantidade.toLocaleString('pt-BR')} × {insumos.find(i => i.id === item.insumoId)?.nome}</li>)}</ul> : <p className="text-sm text-ink/70">Custo informado manualmente; ingredientes ainda não cadastrados.</p>}
          <h4 className="font-bold">Modo de preparo</h4><p className="whitespace-pre-wrap text-sm text-ink/80">{selectedRecipe.preparo || 'Modo de preparo ainda não informado.'}</p>
          <button onClick={() => setDialog({ type: 'receita', id: selectedRecipe.id })} className="pop-button bg-banana px-4 py-2 rounded-xl">Editar Receita</button>
        </div>}
      </FormDialog>}
    </div>
  );
}
