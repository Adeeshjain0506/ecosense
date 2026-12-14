import { Download, FileSpreadsheet } from 'lucide-react';
import { SectionCard } from '../components/ui';
import { api } from '../services/api';

const REPORTS = [
  { key: 'sensors', title: 'Sensor Data CSV', desc: 'All virtual sensor nodes, coordinates, readings, battery, and status.' },
  { key: 'routes', title: 'Routing Table CSV', desc: 'Current next-hop routing table, hop distances, and routing scores.' },
  { key: 'packets', title: 'Packet Transmission CSV', desc: 'Packet delivery paths and status (requires running packet simulation).' },
  { key: 'energy_comparison', title: 'Energy Comparison CSV', desc: 'Nearest Node vs Energy-Aware energy summary (requires running energy comparison).' },
  { key: 'node_energy', title: 'Node-Wise Energy CSV', desc: 'Per-node energy breakdown across algorithms (requires running energy comparison).' },
  { key: 'lifetime', title: 'Network Lifetime CSV', desc: 'Round-by-round active/dead nodes and battery (requires running lifetime simulation).' },
  { key: 'alerts', title: 'Environmental Alerts CSV', desc: 'Triggered environmental threshold alerts.' },
];

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <SectionCard
        title="Reports & CSV Exports"
        subtitle="Download simulation datasets directly from the Python backend"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {REPORTS.map((r) => (
            <div
              key={r.key}
              className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-slate-100 font-medium text-sm">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  {r.title}
                </div>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{r.desc}</p>
              </div>
              <a
                href={api.exportCsvUrl(r.key)}
                download={`ecosense_${r.key}.csv`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 px-3 py-2 text-xs font-medium transition-colors border border-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </a>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
