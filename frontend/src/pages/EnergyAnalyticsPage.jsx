import { useState } from 'react';
import { Battery, Zap } from 'lucide-react';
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

export default function EnergyAnalyticsPage({ state, onRunEnergyCycle, onCompareEnergy, busy }) {
  const [energyComp, setEnergyComp] = useState(null);
  const [loadingComp, setLoadingComp] = useState(false);

  const sensors = state.sensors;
  const totalInitial = sensors.length * 100;
  const totalRemaining = sensors.reduce((a, b) => a + (b.Battery || 0), 0);
  const sensing = sensors.reduce((a, b) => a + (b.Sensing_Energy || 0), 0);
  const tx = sensors.reduce((a, b) => a + (b.Transmission_Energy || 0), 0);
  const rx = sensors.reduce((a, b) => a + (b.Reception_Energy || 0), 0);
  const sleep = sensors.reduce((a, b) => a + (b.Sleep_Energy || 0), 0);
  const totalConsumed = sensing + tx + rx + sleep;

  const activityData = [
    { name: 'Sensing', value: +sensing.toFixed(4) },
    { name: 'Transmission', value: +tx.toFixed(4) },
    { name: 'Reception', value: +rx.toFixed(4) },
    { name: 'Sleep', value: +sleep.toFixed(4) },
  ];

  const handleCompare = async () => {
    setLoadingComp(true);
    try {
      const res = await onCompareEnergy(3000);
      setEnergyComp(res);
    } finally {
      setLoadingComp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Energy Analytics</h2>
          <p className="text-xs text-slate-400">
            4-category energy model: Initial Energy = Consumed Energy + Remaining Energy
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRunEnergyCycle}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-50 cursor-pointer"
          >
            Run Energy Cycle
          </button>
          <button
            onClick={handleCompare}
            disabled={busy || loadingComp}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
          >
            {loadingComp ? 'Comparing...' : 'Run Algorithm Energy Comparison'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Initial Energy" value={totalInitial.toFixed(1)} icon={Battery} accent="cyan" />
        <KpiCard title="Remaining Battery" value={totalRemaining.toFixed(2)} icon={Battery} accent="emerald" />
        <KpiCard title="Total Consumed" value={totalConsumed.toFixed(4)} icon={Zap} accent="teal" />
        <KpiCard
          title="TX / RX / Sensing / Sleep"
          value={`${tx.toFixed(2)} / ${rx.toFixed(2)}`}
          subtitle={`Sensing: ${sensing.toFixed(2)} | Sleep: ${sleep.toFixed(2)}`}
          icon={Zap}
          accent="amber"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <SectionCard title="Energy Consumption by Activity">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }} />
                <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Remaining Battery & Energy by Sensor">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sensors.slice(0, 30)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="Sensor_ID" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }} />
                <Legend />
                <Bar dataKey="Battery" name="Remaining %" fill="#06b6d4" />
                <Bar dataKey="Energy_Consumed" name="Consumed" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {loadingComp && <LoadingState label="Running full energy comparison..." />}

      {energyComp && !loadingComp && (
        <SectionCard
          title="Algorithm-Wise Energy Comparison"
          subtitle="Cumulative energy & efficiency across full network lifetime"
        >
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Algorithm</th>
                    <th className="py-2 pr-3">Total Energy</th>
                    <th className="py-2 pr-3">Delivered Pkts</th>
                    <th className="py-2 pr-3">Energy / Pkt</th>
                    <th className="py-2">Rounds</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {energyComp.comparison.map((row) => (
                    <tr key={row.Algorithm} className="text-slate-200">
                      <td className="py-2 pr-3 font-medium text-emerald-300">{row.Algorithm}</td>
                      <td className="py-2 pr-3 font-mono">{row.Total_Energy_Consumed}</td>
                      <td className="py-2 pr-3 font-mono">{row.Delivered_Packets}</td>
                      <td className="py-2 pr-3 font-mono">{row.Energy_Per_Delivered_Packet ?? '—'}</td>
                      <td className="py-2 font-mono">{row.Rounds_Simulated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={energyComp.round_history.filter((r) => r.Algorithm === 'Energy-Aware').filter((_, i) => i % 25 === 0)}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="Round" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="Cumulative_Energy" stroke="#10b981" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
