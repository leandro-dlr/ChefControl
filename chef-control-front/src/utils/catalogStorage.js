const key = 'chefcontrol.catalogo.v1';
const finite = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
export function loadCatalog(fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (!value || !Array.isArray(value.insumos) || !Array.isArray(value.produtos)) return fallback;
    const validInsumos = value.insumos.every(i => i && finite(i.id) && typeof i.nome === 'string' && finite(i.quantidade) && finite(i.alertaBaixo) && finite(i.custo));
    const validProdutos = value.produtos.every(p => p && finite(p.id) && typeof p.nome === 'string' && finite(p.precoVenda) && finite(p.custoCalculado) && finite(p.vendasMes) && (p.modoCusto !== 'insumos' || Array.isArray(p.ingredientes) && p.ingredientes.every(i => i && finite(i.insumoId) && finite(i.quantidade) && value.insumos.some(s => s.id === i.insumoId))));
    const validPedidos = value.pedidos === undefined || Array.isArray(value.pedidos) && value.pedidos.every(p => p && finite(p.id) && typeof p.cliente === 'string' && typeof p.itens === 'string' && typeof p.dataEntrega === 'string' && finite(p.total) && ['pendente', 'producao', 'pronto', 'entregue'].includes(p.status));
    return validInsumos && validProdutos && validPedidos ? value : fallback;
  } catch { return fallback; }
}

export function saveCatalog(value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { throw new Error('Não foi possível salvar neste navegador. Verifique se o armazenamento local está disponível e tente novamente.'); }
}
