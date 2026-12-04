import { DEFAULT_MARKUP_PERCENT, parseMarkupPercent } from './pricing.js';
import { CNPJ_ERROR, isValidCnpj } from './validators.js';

export const PROFILE_KEY = 'chefcontrol-profile';
export const profileRoles = [
  'Head Confeiteiro & Proprietário',
  'Sous Chef de Pâtisserie',
  'Confeiteiro Sênior de Produção',
  'Gestor de Faturamento & Loja',
];

export function emptyProfile() {
  return {
    version: 1,
    name: '', displayName: '', email: '', role: profileRoles[0],
    business: '', document: '', address: '', photo: '',
    stock: true, oven: true, summary: true,
    markupPercent: DEFAULT_MARKUP_PERCENT,
  };
}

function normalizeProfile(value) {
  const profile = emptyProfile();
  for (const key of ['name', 'displayName', 'email', 'business', 'document', 'address']) {
    if (typeof value[key] === 'string') profile[key] = value[key].trim();
  }
  if (profileRoles.includes(value.role)) profile.role = value.role;
  if (typeof value.photo === 'string' && /^data:image\/(png|jpeg);base64,/i.test(value.photo)) profile.photo = value.photo;
  for (const key of ['stock', 'oven', 'summary']) {
    if (typeof value[key] === 'boolean') profile[key] = value[key];
  }
  try { profile.markupPercent = parseMarkupPercent(value.markupPercent); }
  catch { /* Older or damaged preferences use the default without losing the profile. */ }
  return profile;
}

export function loadProfile() {
  try {
    const value = JSON.parse(localStorage.getItem(PROFILE_KEY));
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    if (value.version !== undefined && value.version !== 1) return null;
    const profile = normalizeProfile(value);
    // Existing local profiles are reused without asking for setup again.
    return profile.name ? profile : null;
  } catch { return null; }
}

export function saveProfile(value) {
  if (value.markupPercent !== undefined) parseMarkupPercent(value.markupPercent);
  const profile = normalizeProfile(value);
  if (!profile.name) throw new Error('Informe seu nome completo.');
  if (!isValidCnpj(profile.document)) throw new Error(CNPJ_ERROR);
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); }
  catch { throw new Error('Não foi possível salvar neste dispositivo. Verifique se há espaço livre no computador.'); }
  return profile;
}

export const profileName = profile => profile.displayName || profile.name;
