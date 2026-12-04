export const PHONE_ERROR = 'Informe um telefone com DDD, como (85) 98765-4321.';
export const CNPJ_ERROR = 'CNPJ inválido. Confira os 14 caracteres e os dígitos verificadores.';

/** Vazio é aceito; preenchido precisa de DDD + 8 ou 9 dígitos, com +55 opcional. */
export function isValidPhone(value) {
  const text = value.trim();
  if (!text) return true;
  if (!/^\+?[\d\s().-]+$/.test(text)) return false;
  let digits = text.replace(/\D/g, '');
  if (text.startsWith('+')) {
    if (!digits.startsWith('55')) return false;
    digits = digits.slice(2);
  }
  return digits.length === 10 || digits.length === 11;
}

/** Aceita o CNPJ numérico e o alfanumérico (em vigor desde julho de 2026). */
export function isValidCnpj(value) {
  const text = value.trim().toUpperCase();
  if (!text) return true;
  const cnpj = text.replace(/[./-]/g, '');
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(.)\1{13}$/.test(cnpj)) return false;
  const digit = length => {
    let weight = length - 7;
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += (cnpj.charCodeAt(i) - 48) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    return sum % 11 < 2 ? 0 : 11 - (sum % 11);
  };
  return digit(12) === Number(cnpj[12]) && digit(13) === Number(cnpj[13]);
}
