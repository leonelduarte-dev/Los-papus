const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'bache-report-auth-token';

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const payload = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(payload?.error || `Error de API (${response.status}).`);
  return payload;
}

export async function fetchReports() {
  const { reports } = await request('/reportes');
  return reports;
}

export async function createReport(details) {
  const body = new FormData();
  body.set('titulo', details.street);
  body.set('descripcion', details.description);
  body.set('nivel_gravedad', 'medio');
  body.set('latitud', String(details.latitude));
  body.set('longitud', String(details.longitude));
  body.set('direccion', details.street);
  body.set('comunidad', details.community);
  if (details.image) body.set('fotografia', details.image);
  const { report } = await request('/reportes', { method: 'POST', body });
  return report;
}

export async function createComment(reportId, details) {
  const { comment } = await request(`/reportes/${encodeURIComponent(reportId)}/comentarios`, {
    method: 'POST',
    body: JSON.stringify({ nombre_autor: details.author, comentario: details.text }),
  });
  return comment;
}
