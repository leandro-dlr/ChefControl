export const NEW_ORDER_DRAFT_KEY = 'chefcontrol.novo-pedido.rascunho';

export const emptyOrderDraft = () => ({
  cliente: '', telefone: '', entrega: '', observacoes: '',
  quantidades: {}, taxa: '0', desconto: '0', pagamento: 'pix', sinal: '50'
});

export function getOrderTotals(produtos, draft) {
  const items = produtos.flatMap(produto => {
    const quantidade = Number(draft.quantidades[produto.id]);
    if (!Number.isSafeInteger(quantidade) || quantidade <= 0) return [];
    const subtotalCents = Math.round(produto.precoVenda * 100) * quantidade;
    return [{ ...produto, quantidade, subtotal: subtotalCents / 100, subtotalCents }];
  });
  const subtotalCents = items.reduce((sum, item) => sum + item.subtotalCents, 0);
  const moneyCents = value => Math.max(0, Math.round((Number(value) || 0) * 100));
  const feeCents = moneyCents(draft.taxa);
  const discountCents = moneyCents(draft.desconto);
  const totalCents = Math.max(0, subtotalCents + feeCents - discountCents);
  const depositPercent = Math.min(100, Math.max(0, Number(draft.sinal) || 0));
  return {
    items, count: items.reduce((sum, item) => sum + item.quantidade, 0),
    subtotal: subtotalCents / 100, fee: feeCents / 100, discount: discountCents / 100,
    total: totalCents / 100, deposit: Math.round(totalCents * depositPercent / 100) / 100
  };
}

export function restoreOrderDraft(value) {
  const draft = emptyOrderDraft();
  if (!value || typeof value !== 'object') return draft;
  for (const key of Object.keys(draft)) {
    if (key !== 'quantidades' && typeof value[key] === 'string') draft[key] = value[key];
  }
  if (value.quantidades && typeof value.quantidades === 'object') {
    draft.quantidades = Object.fromEntries(Object.entries(value.quantidades).filter(([, quantity]) => Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 999));
  }
  return draft;
}
