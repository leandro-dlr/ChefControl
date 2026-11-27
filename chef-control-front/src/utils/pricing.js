import { markedUpCost } from './recipeCost.js';

export const DEFAULT_MARKUP_PERCENT = 50;
export const MAX_MARKUP_PERCENT = 10000;
export const MAX_SALE_PRICE = 1000000;

export function parseMarkupPercent(value) {
  const validType = typeof value === 'number' || (typeof value === 'string' && value.trim() !== '');
  const percentage = Number(value);
  if (!validType || !Number.isFinite(percentage) || percentage < 0 || percentage > MAX_MARKUP_PERCENT) {
    throw new Error('Informe um ganho sobre o custo entre 0% e 10.000%.');
  }
  if (Math.abs(percentage * 100 - Math.round(percentage * 100)) > 1e-7) {
    throw new Error('Use até duas casas decimais na porcentagem de ganho.');
  }
  return percentage;
}

export function suggestedPrice(cost, percentage = DEFAULT_MARKUP_PERCENT) {
  if (typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0) return null;
  try { return markedUpCost(cost, parseMarkupPercent(percentage)); }
  catch { return null; }
}

export const formatMarkup = value => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
