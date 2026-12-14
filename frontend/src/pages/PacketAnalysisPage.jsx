import { Activity, CheckCircle2, Send, XCircle } from 'lucide-react';
import { KpiCard, SectionCard, StatusBadge } from '../components/ui';

export default function PacketAnalysisPage({ state, onRunPackets, busy }) {
  const { packet_summary, packet_logs } = state;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Packet Transmission Analysis</h2>
          <p className="text-xs text-slate-400">
            Simulate multi-hop packet delivery from active sensors to Base Station (50, 50)
          </p>
        </div>
        <button
          onClick={onRunPackets}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          Run Packet Simulation
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Generated Packets" value={packet_summary.Generated_Packets ?? 0} icon={Send} accent="cyan" />
        <KpiCard title="Delivered Packets" value={packet_summary.Delivered_Packets ?? 0} icon={CheckCircle2} accent="emerald" />
        <KpiCard title="Failed Packets" value={packet_summary.Failed_Packets ?? 0} icon={XCircle} accent="rose" />
        <KpiCard title="Packet Delivery Ratio" value={`${packet_summary.PDR ?? 0}%`} icon={Activity} accent="teal" />
      </div>

      <SectionCard
        title="Packet Transmission Logs"
        subtitle={
          packet_logs.length === 0
            ? 'Click "Run Packet Simulation" to generate transmission logs'
            : `${packet_logs.length} packet paths recorded`
        }
      >
        {packet_logs.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No packet logs yet. Run a packet simulation to inspect hop-by-hop paths.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-[480px]">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                <tr>
                  <th className="py-2 pr-4">Source Sensor</th>
                  <th className="py-2 pr-4">Communication Path</th>
                  <th className="py-2">Delivery Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {packet_logs.map((log, idx) => (
                  <tr key={idx} className="text-slate-300">
                    <td className="py-2.5 pr-4 font-mono text-emerald-300">{log.Sensor_ID}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-300">{log.Path}</td>
                    <td className="py-2.5">
                      <StatusBadge status={log.Status} />
                    </td>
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
