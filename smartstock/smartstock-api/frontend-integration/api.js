// Copie para smartstock/src/api.js  (opcional: crie .env no front com VITE_API_URL=http://localhost:3000)
const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function request(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Erro na requisição');
  return data;
}

export const api = {
  listProducts: (search = '') => request(`/products?search=${encodeURIComponent(search)}`),
  createProduct: (p) => request('/products', { method: 'POST', body: p }),
  updateProduct: (id, p) => request(`/products/${id}`, { method: 'PUT', body: p }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  listMovements: () => request('/movements'),
  createMovement: (m) => request('/movements', { method: 'POST', body: m }), // {product_id, type:'ENTRADA'|'SAIDA', quantity, responsible, note}
  dashboard: () => request('/dashboard'),
  reports: () => request('/reports'),
};
