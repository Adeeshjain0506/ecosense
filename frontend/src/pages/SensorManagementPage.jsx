import { useMemo, useState } from 'react';
import { RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { SectionCard, StatusBadge } from '../components/ui';

export default function SensorManagementPage({ state, onGenerate, onReset, busy }) {
  const [nodeCount, setNodeCount] = useState(state.number_of_nodes || 20);
  const [seed, setSeed] = useState(state.seed || 42);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('Sensor_ID');
  const [selectedSensor, setSelectedSensor] = useState(null);

  const filtered = useMemo(() => {
    return state.sensors
      .filter((s) => {
        if (statusFilter !== 'All' && s.Status !== statusFilter) return false;
        if (search && !s.Sensor_ID.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'Sensor_ID') return a.Sensor_ID.localeCompare(b.Sensor_ID, undefined, { numeric: true });
        return (b[sortBy] ?? 0) - (a[sortBy] ?? 0);
      });
  }, [state.sensors, search, statusFilter, sortBy]);

  return (
    <div className="space-y-6">
      <SectionCard
        title="Sensor Network Configuration"
        subtitle="Generate virtual sensor nodes (10 to 100) or reset the current network"
      >
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Number of Sensor Nodes: <span className="text-emerald-400 font-mono">{nodeCount}</span>
            </label>
            <input
              type="range"
              min={10}
              max={100}
              value={nodeCount}
              onChange={(e) => setNodeCount(Number(e.target.value))}
              className="w-56 accent-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Random Seed</label>
            <input
              type="number"
              min={0}
              max={100000}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-28 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs font-mono text-slate-200"
            />
          </div>
          <button
            onClick={() => onGenerate(nodeCount, seed)}
            disabled={busy}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
          >
            Generate Network
          </button>
          <button
            onClick={onReset}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Network
          </button>
        </div>
      </SectionCard>

      <div className="grid lg:grid-cols-3 gap-6">
        <SectionCard
          className="lg:col-span-2"
          title="Virtual Sensor Nodes"
          subtitle={`Showing ${filtered.length} of ${state.sensors.length} nodes`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  placeholder="Search ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 w-32"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Sleeping">Sleeping</option>
                <option value="Dead">Dead</option>
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="Sensor_ID">Sort: ID</option>
                <option value="Battery">Sort: Battery</option>
                <option value="Temperature">Sort: Temp</option>
                <option value="Air_Quality">Sort: Air Quality</option>
              </select>
            </div>
          }
        >
          <div className="overflow-x-auto max-h-[460px]">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                <tr>
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Coords (X, Y)</th>
                  <th className="py-2 pr-3">Temp (°C)</th>
                  <th className="py-2 pr-3">Humidity (%)</th>
                  <th className="py-2 pr-3">Air Quality</th>
                  <th className="py-2 pr-3">Battery</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((s) => (
                  <tr
                    key={s.Sensor_ID}
                    onClick={() => setSelectedSensor(s)}
                    className={`cursor-pointer hover:bg-slate-800/40 transition-colors ${
                      selectedSensor?.Sensor_ID === s.Sensor_ID ? 'bg-emerald-500/10' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 font-mono text-emerald-300">{s.Sensor_ID}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300">
                      ({s.X}, {s.Y})
                    </td>
                    <td className="py-2 pr-3 font-mono">{s.Temperature}</td>
                    <td className="py-2 pr-3 font-mono">{s.Humidity}</td>
                    <td className="py-2 pr-3 font-mono">{s.Air_Quality}</td>
                    <td className="py-2 pr-3 font-mono">{Number(s.Battery).toFixed(2)}%</td>
                    <td className="py-2">
                      <StatusBadge status={s.Status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Sensor Details" subtitle="Click any row to inspect">
          {!selectedSensor ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 text-xs">
              <SlidersHorizontal className="w-6 h-6 mb-2 text-slate-600" />
              Select a sensor node from the table to view its full telemetry and energy breakdown.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-base font-mono font-semibold text-emerald-300">
                  {selectedSensor.Sensor_ID}
                </span>
                <StatusBadge status={selectedSensor.Status} />
              </div>
              {[
                ['Coordinates', `(${selectedSensor.X}, ${selectedSensor.Y})`],
                ['Temperature', `${selectedSensor.Temperature} °C`],
                ['Humidity', `${selectedSensor.Humidity} %`],
                ['Air Quality', `${selectedSensor.Air_Quality}`],
                ['Battery', `${Number(selectedSensor.Battery).toFixed(4)} %`],
                ['Sensing Energy', `${Number(selectedSensor.Sensing_Energy || 0).toFixed(4)}`],
                ['TX Energy', `${Number(selectedSensor.Transmission_Energy || 0).toFixed(4)}`],
                ['RX Energy', `${Number(selectedSensor.Reception_Energy || 0).toFixed(4)}`],
                ['Sleep Energy', `${Number(selectedSensor.Sleep_Energy || 0).toFixed(4)}`],
                ['Total Consumed', `${Number(selectedSensor.Energy_Consumed || 0).toFixed(4)}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-mono text-slate-200">{v}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
