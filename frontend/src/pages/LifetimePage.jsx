import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard, LoadingState, SectionCard } from '../components/ui';

export default function LifetimePage({ onCompareRouting, busy }) {
  const [maxRounds, setMaxRounds] = useState(3000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await onCompareRouting(maxRounds);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  const mergedSeries = (() => {
    if (!data) return [];
    const nMap = new Map(data.nearest_history.map((r) => [r.Round, r]));
    const eMap = new Map(data.energy_history.map((r) => [r.Round, r]));
    const maxR = Math.max(
      data.nearest_history.at(-1)?.Round || 0,
      data.energy_history.at(-1)?.Round || 0
    );
    const step = Math.max(1, Math.floor(maxR / 120));
    const out = [];
    for (let r = 1; r <= maxR; r += step) {
      const n = nMap.get(r);
      const e = eMap.get(r);
      out.push({
        Round: r,
        Nearest_Active: n?.Active_Nodes ?? 0,
        Energy_Active: e?.Active_Nodes ?? 0,
        Nearest_Dead: n?.Dead_Nodes ?? null,
        Energy_Dead: e?.Dead_Nodes ?? null,
        Nearest_Battery: n?.Average_Battery ?? 0,
        Energy_Battery: e?.Average_Battery ?? 0,
      });
    }
    return out;
  })();

  const nearestRow = data?.comparison?.find((c) => c.Algorithm === 'Nearest Node');
  const energyRow = data?.comparison?.find((c) => c.Algorithm === 'Energy-Aware');

  return (
    <div className="space-y-6">
      <SectionCard
        title="Network Lifetime Analysis (FND / HND / LND)"
        subtitle="Compare Nearest Node vs Energy-Aware Routing until all nodes deplete"
        action={
          <div className="flex items-center gap-3">
            <label className="text-xs text-slate-400">
              Max Rounds:
              <input
                type="number"
                min={100}
                max={10000}
                value={maxRounds}
                onChange={(e) => setMaxRounds(Number(e.target.value))}
                className="ml-2 w-24 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs font-mono text-slate-200"
              />
            </label>
            <button
              onClick={handleRun}
              disabled={busy || loading}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Simulating...' : 'Run Lifetime Comparison'}
            </button>
          </div>
        }
      >
        {loading && <LoadingState label="Simulating network lifetime for both algorithms..." />}

        {!data && !loading && (
          <p className="text-xs text-slate-400 py-8 text-center">
            Click &quot;Run Lifetime Comparison&quot; to simulate FND, HND, and LND for both routing strategies.
          </p>
        )}

        {data && !loading && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              <KpiCard title="Nearest FND" value={nearestRow?.FND ?? '—'} accent="cyan" />
              <KpiCard title="Energy-Aware FND" value={energyRow?.FND ?? '—'} accent="emerald" />
              <KpiCard title="Nearest HND" value={nearestRow?.HND ?? '—'} accent="cyan" />
              <KpiCard title="Energy-Aware HND" value={energyRow?.HND ?? '—'} accent="emerald" />
              <KpiCard title="Nearest LND" value={nearestRow?.LND ?? '—'} accent="cyan" />
              <KpiCard title="Energy-Aware LND" value={energyRow?.LND ?? '—'} accent="emerald" />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="h-64">
                <p className="text-xs font-medium text-slate-300 mb-2">Active Nodes vs Simulation Rounds</p>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mergedSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="Round" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }} />
                    <Legend />
                    <Line type="monotone" dataKey="Nearest_Active" name="Nearest Node" stroke="#06b6d4" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="Energy_Active" name="Energy-Aware" stroke="#10b981" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="h-64">
                <p className="text-xs font-medium text-slate-300 mb-2">Average Battery (%) vs Rounds</p>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mergedSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="Round" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }} />
                    <Legend />
                    <Line type="monotone" dataKey="Nearest_Battery" name="Nearest Node" stroke="#06b6d4" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="Energy_Battery" name="Energy-Aware" stroke="#10b981" dot={false} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="h-64 lg:col-span-2">
                <p className="text-xs font-medium text-slate-300 mb-2">FND, HND, and LND Comparison</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="Algorithm" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }} />
                    <Legend />
                    <Bar dataKey="FND" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="HND" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="LND" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
