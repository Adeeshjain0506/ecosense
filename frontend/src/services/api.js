const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // ignore parse error
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  getState: () => request('/state'),
  generateNetwork: (number_of_nodes, seed = 42) =>
    request('/network/generate', {
      method: 'POST',
      body: JSON.stringify({ number_of_nodes, seed }),
    }),
  resetNetwork: () => request('/network/reset', { method: 'POST' }),
  setStrategy: (strategy) =>
    request('/routing/strategy', {
      method: 'POST',
      body: JSON.stringify({ strategy }),
    }),
  runEnergyCycle: () => request('/simulation/energy-cycle', { method: 'POST' }),
  runPacketSimulation: () => request('/simulation/packets', { method: 'POST' }),
  runLifetime: (max_rounds = 3000, routing_strategy = 'energy_aware') =>
    request('/simulation/lifetime', {
      method: 'POST',
      body: JSON.stringify({ max_rounds, routing_strategy }),
    }),
  compareRouting: (max_rounds = 3000) =>
    request('/simulation/compare-routing', {
      method: 'POST',
      body: JSON.stringify({ max_rounds }),
    }),
  compareEnergy: (max_rounds = 3000) =>
    request('/simulation/compare-energy', {
      method: 'POST',
      body: JSON.stringify({ max_rounds }),
    }),
  evaluateAlerts: (thresholds) =>
    request('/alerts/evaluate', {
      method: 'POST',
      body: JSON.stringify(thresholds),
    }),
  saveAlerts: () => request('/alerts/save', { method: 'POST' }),
  getAlertHistory: (limit = 500) => request(`/alerts/history?limit=${limit}`),
  exportCsvUrl: (reportType) => `${API_BASE}/export/${reportType}`,
};
