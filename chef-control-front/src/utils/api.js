const base = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '');

export async function request(path, { method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method, signal,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Não foi possível acessar os dados. Feche e abra o ChefControl novamente.');
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail)
      ? data.detail.map(item => `${item.loc.slice(1).join('.')}: ${item.msg}`).join('; ')
      : 'Não foi possível concluir a operação. Tente novamente.');
  }
  return response.json();
}
