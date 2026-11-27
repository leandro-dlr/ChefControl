import { initialInsumos, initialProdutos, initialPedidos } from '../src/utils/mockData.js';
import { emptyProfile } from '../src/utils/profile.js';

export const testProfile = {
  ...emptyProfile(), name: 'Marina Costa', displayName: 'Marina', email: 'marina@example.com',
};

export const catalog = {
  insumos: initialInsumos,
  produtos: initialProdutos.map(product => ({ ...product, ingredientes: [{ insumoId: 1, quantidade: 1 }] })),
  pedidos: initialPedidos,
  entradas: [],
};
