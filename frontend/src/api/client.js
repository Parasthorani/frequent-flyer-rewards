const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getFlyers: (search = '') =>
    request(`/flyers?search=${encodeURIComponent(search)}&limit=100`),

  getPointStatus: (flyerId) => request(`/flyers/${flyerId}/point-status`),

  getRewards: (flyerId) => request(`/flyers/${flyerId}/rewards`),

  getSectors: () => request('/sectors'),

  redeem: async (body) => {
    const res = await fetch(`${BASE}/redeem`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status >= 500) {
      throw new Error(data.error || data.message || 'Server error');
    }
    return data;
  },

  earn: async (body) => {
    const res = await fetch(`${BASE}/points/earn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status >= 500) {
      throw new Error(data.error || data.message || 'Server error');
    }
    return data;
  },
};
