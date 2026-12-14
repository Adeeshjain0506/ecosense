import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { LoadingState, SectionCard } from '../components/ui';

export default function ComparisonPage({ state, onGenerate, onCompareRouting, onCompareEnergy, busy }) {
  const [nodes, setNodes] = useState(state.number_of_nodes || 20);
  const [maxRounds, setMaxRounds] = useState(3000);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleRunExperiment = async () => {
    setLoading(true);
    try {
      if (nodes !== state.number_of_nodes) {
        await onGenerate(nodes, state.seed || 42);
      }
      const [routingRes, energyRes] = await Promise.all([
        onCompareRouting(maxRounds),
        onCompareEnergy(maxRounds),
      ]);
      setResult({ routing: routingRes.comparison, energy: energyRes.comparison });
    } finally {
      setLoading(false);
    }
  };

  const nLife = result?.routing?.find((r) => r.Algorithm === 'Nearest Node');
  const eLife = result?.routing?.find((r) => r.Algorithm === 'Energy-Aware');
  const nEng = result?.energy?.find((r) => r.Algorithm === 'Nearest Node');
  const eEng = result?.energy?.find((r) => r.Algorithm === 'Energy-Aware');

  const rows = result
    ? [
        { metric: 'FND (First Node Dead)', nearest: nLife?.FND, energy: eLife?.FND, higherBetter: true },
        { metric: 'HND (Half Nodes Dead)', nearest: nLife?.HND, energy: eLife?.HND, higherBetter: true },
        { metric: 'LND (Last Node Dead)', nearest: nLife?.LND, energy: eLife?.LND, higherBetter: true },
        { metric: 'Total Energy Consumed', nearest: nEng?.Total_Energy_Consumed, energy: eEng?.Total_Energy_Consumed, higherBetter: false },
        { metric: 'Generated Packets', nearest: nEng?.Generated_Packets, energy: eEng?.Generated_Packets, higherBetter: true },
        { metric: 'Delivered Packets', nearest: nEng?.Delivered_Packets, energy: eEng?.Delivered_Packets, higherBetter: true },
        { metric: 'Failed Packets', nearest: nEng?.Failed_Packets, energy: eEng?.Failed_Packets, higherBetter: false },
        { metric: 'Overall PDR (%)', nearest: nEng?.Overall_PDR, energy: eEng?.Overall_PDR, higherBetter: true },
        { metric: 'Energy per Delivered Packet', nearest: nEng?.Energy_Per_Delivered_Packet, energy: eEng?.Energy_Per_Delivered_Packet, higherBetter: false },
        { metric: 'Average Energy per Round', nearest: nEng?.Average_Energy_Per_Round, energy: eEng?.Average_Energy_Per_Round, higherBetter: false },
        { metric: 'Total Simulation Rounds', nearest: nEng?.Rounds_Simulated, energy: eEng?.Rounds_Simulated, higherBetter: true },
      ]
    : [];

  return (
    <div className="space-y-6">
      <SectionCard
        title="Routing Algorithm Comparison Experiment"
        subtitle="Runs both Nearest Node and Energy-Aware Routing from identical initial sensor conditions"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs text-slate-400">
              Nodes:
              <input
                type="number"
                min={10}
                max={100}
                value={nodes}
                onChange={(e) => setNodes(Number(e.target.value))}
                className="ml-2 w-20 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs font-mono text-slate-200"
              />
            </label>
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
              onClick={handleRunExperiment}
              disabled={busy || loading}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Running Experiment...' : 'Compare Routing Algorithms'}
            </button>
          </div>
        }
      >
        {loading && <LoadingState label="Running side-by-side routing experiment..." />}

        {!result && !loading && (
          <p className="text-xs text-slate-400 py-8 text-center">
            Configure node count and max rounds, then click &quot;Compare Routing Algorithms&quot;.
          </p>
        )}

        {result && !loading && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4">Performance Metric</th>
                  <th className="py-2.5 pr-4">Nearest Node</th>
                  <th className="py-2.5 pr-4">Energy-Aware</th>
                  <th className="py-2.5">Better Performer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {rows.map((r) => {
                  const nVal = Number(r.nearest);
                  const eVal = Number(r.energy);
                  let winner = 'Tie';
                  if (!Number.isNaN(nVal) && !Number.isNaN(eVal) && nVal !== eVal) {
                    const eWins = r.higherBetter ? eVal > nVal : eVal < nVal;
                    winner = eWins ? 'Energy-Aware' : 'Nearest Node';
                  }
                  return (
                    <tr key={r.metric} className="text-slate-200">
                      <td className="py-2.5 pr-4 font-medium">{r.metric}</td>
                      <td className="py-2.5 pr-4 font-mono text-cyan-300">{r.nearest ?? '—'}</td>
                      <td className="py-2.5 pr-4 font-mono text-emerald-300">{r.energy ?? '—'}</td>
                      <td className="py-2.5">
                        {winner === 'Tie' ? (
                          <span className="text-slate-400">Tie</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                            <Trophy className="w-3.5 h-3.5" /> {winner}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
