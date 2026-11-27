export const initialInsumos = [
  { id: 1, nome: 'Leite Condensado (Caixa 395g)', quantidade: 15, alertaBaixo: 5, custo: 6.50 },
  { id: 2, nome: 'Chocolate em Pó 50% (Kg)', quantidade: 2.5, alertaBaixo: 1, custo: 35.00 },
  { id: 3, nome: 'Manteiga (500g)', quantidade: 2, alertaBaixo: 1, custo: 18.00 },
  { id: 4, nome: 'Forminhas N4 (Cento)', quantidade: 8, alertaBaixo: 2, custo: 3.50 },
  { id: 5, nome: 'Coco Ralado (Kg)', quantidade: 0.5, alertaBaixo: 1, custo: 40.00 }
];

export const initialProdutos = [
  { 
    id: 1, nome: 'Cento de Brigadeiro Tradicional', precoVenda: 120.00, 
    custoCalculado: 48.50, imagem: 'https://placehold.co/300x200/451a03/white?text=Brigadeiro', vendasMes: 12
  },
  { 
    id: 2, nome: 'Cento de Beijinho', precoVenda: 110.00, 
    custoCalculado: 42.00, imagem: 'https://placehold.co/300x200/fef3c7/b45309?text=Beijinho', vendasMes: 8
  }
];

export const initialPedidos = [
  { id: 101, cliente: 'Ana Carolina', dataEntrega: '2026-10-15', total: 240.00, status: 'pendente', itens: '2x Cento Brigadeiro' },
  { id: 102, cliente: 'Festas & Cia', dataEntrega: '2026-10-12', total: 330.00, status: 'producao', itens: '1x Cento Brigadeiro, 2x Cento Beijinho' },
  { id: 103, cliente: 'Roberto Silva', dataEntrega: '2026-10-09', total: 120.00, status: 'pronto', itens: '1x Cento Brigadeiro' },
  { id: 104, cliente: 'Juliana Costa', dataEntrega: '2026-10-05', total: 110.00, status: 'entregue', itens: '1x Cento Beijinho' }
];
