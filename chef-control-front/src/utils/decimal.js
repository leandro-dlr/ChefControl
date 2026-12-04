// Leitura de números digitados no padrão brasileiro, independente do idioma do Windows.
const AMBIGUOUS = /^-?[1-9]\d{0,2}\.\d{3}$/;

export const isAmbiguousDecimal = text => AMBIGUOUS.test(String(text).trim());

/** Devolve o número com ponto decimal ("1050.5") ou null quando o texto não é claro. */
export function normalizeDecimal(text) {
  const value = String(text).trim();
  if (isAmbiguousDecimal(value)) return null;
  // Com ponto de milhar: 1.050,00 ou 1.000.000
  if (/^-?[1-9]\d{0,2}(\.\d{3})+,\d*$/.test(value) || /^-?[1-9]\d{0,2}(\.\d{3}){2,}$/.test(value)) {
    return value.replaceAll('.', '').replace(',', '.').replace(/\.$/, '');
  }
  // Sem milhar: 10,5 ou 10.5
  if (/^-?(\d+([.,]\d*)?|[.,]\d+)$/.test(value)) {
    return value.replace(',', '.').replace(/\.$/, '').replace(/^(-?)\./, '$10.');
  }
  return null;
}

export const displayDecimal = value => String(value ?? '').replace('.', ',');

export function decimalError(text, { required, min, max, decimals }) {
  if (String(text).trim() === '') return required ? 'Preencha este campo.' : '';
  if (isAmbiguousDecimal(text)) return 'Valor ambíguo. Para milhar, digite sem ponto (1000); para decimais, use vírgula.';
  const normalized = normalizeDecimal(text);
  if (normalized === null) return 'Digite um número, como 10,50.';
  if ((normalized.split('.')[1]?.length ?? 0) > decimals) return decimals === 0 ? 'Digite um número inteiro.' : `Use no máximo ${decimals} casas decimais.`;
  const number = Number(normalized);
  const format = limit => Number(limit).toLocaleString('pt-BR', { maximumFractionDigits: 6 });
  if (min !== undefined && number < Number(min)) return `O valor mínimo é ${format(min)}.`;
  if (max !== undefined && number > Number(max)) return `O valor máximo é ${format(max)}.`;
  return '';
}
