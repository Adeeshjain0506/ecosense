import {
  Activity,
  Battery,
  CheckCircle2,
  Cpu,
  Moon,
  Skull,
  Thermometer,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard, SectionCard, StatusBadge } from '../components/ui';

export default function DashboardPage({ state, onRunPackets, onRunEnergyCycle, busy }) {
  const { summary, sensors, alerts, packet_summary, strategy } = state;

  const statusData = [
    { name: 'Active', value: summary.Active_Nodes || 0, color: '#10b981' },
    { name: 'Sleeping', value: summary.Sleeping_Nodes || 0, color: '#f59e0b' },
    { name: 'Dead', value: summary.Dead_Nodes || 0, color: '#f43f5e' },
  ].filter((d) => d.value > 0);

  const batteryBuckets = [
    { range: '0-20%', count: sensors.filter((s) => s.Battery <= 20).length },
    { range: '21-50%', count: sensors.filter((s) => s.Battery > 20 && s.Battery <= 50).length },
    { range: '51-80%', count: sensors.filter((s) => s.Battery > 50 && s.Battery <= 80).length },
    { range: '81-100%', count: sensors.filter((s) => s.Battery > 80).length },
  ];

  const energyTotals = [
    {
      name: 'Sensing',
      value: Number(sensors.reduce((a, b) => a + (b.Sensing_Energy || 0), 0).toFixed(4)),
    },
    {
      name: 'TX',
      value: Number(sensors.reduce((a, b) => a + (b.Transmission_Energy || 0), 0).toFixed(4)),
    },
    {
      name: 'RX',
      value: Number(sensors.reduce((a, b) => a + (b.Reception_Energy || 0), 0).toFixed(4)),
    },
    {
      name: 'Sleep',
      value: Number(sensors.reduce((a, b) => a + (b.Sleep_Energy || 0), 0).toFixed(4)),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Network Overview Dashboard</h2>
          <p className="text-xs text-slate-400">
            Active Strategy:{' '}
            <span className="text-emerald-400 font-mono">
              {strategy === 'energy_aware' ? 'Energy-Aware Routing' : 'Nearest Node Routing'}
            </span>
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
            onClick={onRunPackets}
            disabled={busy}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold disabled:opacity-50 cursor-pointer"
          >
            Simulate Packets
          </button>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Sensor Nodes" value={summary.Total_Nodes} icon={Cpu} accent="cyan" />
        <KpiCard title="Active Nodes" value={summary.Active_Nodes} icon={CheckCircle2} accent="emerald" />
        <KpiCard title="Sleeping Nodes" value={summary.Sleeping_Nodes} icon={Moon} accent="amber" />
        <KpiCard title="Dead Nodes" value={summary.Dead_Nodes} icon={Skull} accent="rose" />
        <KpiCard
          title="Average Battery"
          value={`${summary.Average_Battery}%`}
          icon={Battery}
          accent="emerald"
        />
        <KpiCard
          title="Total Energy Consumed"
          value={summary.Total_Energy_Consumed}
          icon={Zap}
          accent="teal"
        />
        <KpiCard
          title="Average Temperature"
          value={`${summary.Average_Temperature} °C`}
          icon={Thermometer}
          accent="amber"
        />
        <KpiCard
          title="Packet Delivery Ratio"
          value={`${packet_summary.PDR ?? 0}%`}
          subtitle={`${packet_summary.Delivered_Packets}/${packet_summary.Generated_Packets} pkts`}
          icon={Activity}
          accent="cyan"
        />
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        <SectionCard title="Node Status Distribution" subtitle="Active vs Sleeping vs Dead">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Battery Distribution" subtitle="Nodes grouped by remaining %">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={batteryBuckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="range" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Energy Consumption Overview" subtitle="Cumulative energy by activity">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={energyTotals}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: 8 }}
                />
                <Bar dataKey="value" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Recent Alerts & Environmental Summary */}
      <SectionCard
        title="Recent Environmental Alerts"
        subtitle={`${alerts.length} active threshold alerts detected`}
      >
        {alerts.length === 0 ? (
          <p className="text-xs text-slate-400">No environmental alerts under current thresholds.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Sensor</th>
                  <th className="py-2 pr-4">Parameter</th>
                  <th className="py-2 pr-4">Value</th>
                  <th className="py-2 pr-4">Threshold</th>
                  <th className="py-2 pr-4">Severity</th>
                  <th className="py-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {alerts.slice(0, 6).map((a, idx) => (
                  <tr key={idx} className="text-slate-300">
                    <td className="py-2 pr-4 font-mono text-emerald-300">{a.Sensor_ID}</td>
                    <td className="py-2 pr-4">{a.Parameter}</td>
                    <td className="py-2 pr-4 font-mono">{a.Current_Value}</td>
                    <td className="py-2 pr-4 font-mono text-slate-400">{a.Threshold}</td>
                    <td className="py-2 pr-4">
                      <StatusBadge status={a.Severity} />
                    </td>
                    <td className="py-2 text-slate-400">{a.Message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
