import { GitBranch } from 'lucide-react';
import { SectionCard } from '../components/ui';

export default function RoutingPage({ state, onChangeStrategy, busy }) {
  const isEnergy = state.strategy === 'energy_aware';

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <button
          onClick={() => onChangeStrategy('nearest')}
          disabled={busy}
          className={`text-left rounded-xl border p-5 transition-all cursor-pointer ${
            !isEnergy
              ? 'border-cyan-500/60 bg-cyan-500/10'
              : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Nearest Node Routing</h3>
            {!isEnergy && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                ACTIVE
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Selects the eligible next-hop node with the shortest Euclidean distance that is closer
            to the Base Station (50, 50) than the current node.
          </p>
        </button>

        <button
          onClick={() => onChangeStrategy('energy_aware')}
          disabled={busy}
          className={`text-left rounded-xl border p-5 transition-all cursor-pointer ${
            isEnergy
              ? 'border-emerald-500/60 bg-emerald-500/10'
              : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Energy-Aware Routing</h3>
            {isEnergy && (
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                ACTIVE
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            Evaluates estimated transmission energy (<code className="text-emerald-300">Etx = Ebase + Eamp × d²</code>),
            reception energy, and candidate relay battery to balance load and extend network lifetime.
          </p>
        </button>
      </div>

      <SectionCard
        title="Routing Table"
        subtitle={`Computed by build_routes() using ${isEnergy ? 'energy_aware' : 'nearest'} strategy`}
        action={
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-400">
            <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
            {state.routes.length} routes
          </div>
        }
      >
        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-xs">
            <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
              <tr>
                <th className="py-2 pr-3">Sensor ID</th>
                <th className="py-2 pr-3">Next Hop</th>
                <th className="py-2 pr-3">Hop Distance</th>
                <th className="py-2 pr-3">Distance to Base</th>
                <th className="py-2 pr-3">Estimated TX Energy</th>
                <th className="py-2 pr-3">Routing Score</th>
                <th className="py-2">Strategy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {state.routes.map((r) => (
                <tr key={r.Sensor_ID} className="text-slate-300">
                  <td className="py-2 pr-3 font-mono text-emerald-300">{r.Sensor_ID}</td>
                  <td className="py-2 pr-3 font-mono text-cyan-300">{r.Next_Hop}</td>
                  <td className="py-2 pr-3 font-mono">{r.Hop_Distance}</td>
                  <td className="py-2 pr-3 font-mono">{r.Distance_To_Base}</td>
                  <td className="py-2 pr-3 font-mono">{r.Estimated_TX_Energy}</td>
                  <td className="py-2 pr-3 font-mono">{r.Routing_Score ?? '—'}</td>
                  <td className="py-2 font-mono text-slate-400">{r.Strategy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
