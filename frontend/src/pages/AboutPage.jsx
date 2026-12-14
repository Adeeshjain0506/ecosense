import { SectionCard } from '../components/ui';

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <SectionCard
        title="About EcoSense — Project Documentation"
        subtitle="Madhav Institute of Technology and Science (MITS), Gwalior • B.Tech AI & Data Science"
      >
        <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
          <p>
            <strong>EcoSense (Sustainable Wireless Sensor Network Simulator)</strong> is a
            software-based simulation platform designed to analyze energy consumption, routing
            efficiency, packet delivery ratio, and network lifetime in Wireless Sensor Networks
            (WSNs). All sensor readings, coordinates, and packet transmissions are generated in
            software—no physical sensors or live external APIs are connected.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h4 className="font-semibold text-emerald-300">Objectives</h4>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li>Generate 10–100 virtual sensor nodes with environmental readings.</li>
                <li>Implement Nearest Node Routing and Energy-Aware Routing.</li>
                <li>Model Sensing, Transmission, Reception, and Sleep energy.</li>
                <li>Analyze network lifetime using FND, HND, and LND.</li>
                <li>Persist environmental threshold alerts in SQLite.</li>
              </ul>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h4 className="font-semibold text-cyan-300">Limitations & Future Scope</h4>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li>Uses virtual sensors and randomly generated readings.</li>
                <li>Simplified radio energy model without wireless interference or collisions.</li>
                <li>Future: ESP32/Arduino hardware integration, ML predictive analytics, cloud deployment.</li>
              </ul>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Historical Experimental Results (Project Report Benchmarks)"
        subtitle="Reference benchmarks from EcoSense_Project_Report(1).pdf — separate from live simulations"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            <strong>Model Note:</strong> The 100% PDR values in the report reflect simplified
            simulation assumptions (no packet collisions, interference, or random wireless loss) and
            do not represent real-world wireless reliability.
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-xs font-semibold text-slate-200 mb-2">20 Sensor Nodes</h4>
              <table className="w-full text-left text-xs border border-slate-800 rounded-lg overflow-hidden">
                <thead className="bg-slate-950 text-slate-400">
                  <tr>
                    <th className="p-2">Metric</th>
                    <th className="p-2">Nearest Node</th>
                    <th className="p-2">Energy-Aware</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono">
                  <tr><td className="p-2 font-sans">FND</td><td className="p-2">1863</td><td className="p-2 text-emerald-300">2035</td></tr>
                  <tr><td className="p-2 font-sans">HND</td><td className="p-2">2111</td><td className="p-2 text-emerald-300">2207</td></tr>
                  <tr><td className="p-2 font-sans">LND</td><td className="p-2">2315</td><td className="p-2 text-emerald-300">2498</td></tr>
                  <tr><td className="p-2 font-sans">Delivered Packets</td><td className="p-2">3154</td><td className="p-2 text-emerald-300">4817</td></tr>
                  <tr><td className="p-2 font-sans">PDR</td><td className="p-2">100%</td><td className="p-2">100%</td></tr>
                  <tr><td className="p-2 font-sans">Energy / Delivered Pkt</td><td className="p-2">0.6341</td><td className="p-2 text-emerald-300">0.4152</td></tr>
                </tbody>
              </table>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-200 mb-2">50 Sensor Nodes</h4>
              <table className="w-full text-left text-xs border border-slate-800 rounded-lg overflow-hidden">
                <thead className="bg-slate-950 text-slate-400">
                  <tr>
                    <th className="p-2">Metric</th>
                    <th className="p-2">Nearest Node</th>
                    <th className="p-2">Energy-Aware</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono">
                  <tr><td className="p-2 font-sans">FND</td><td className="p-2">1615</td><td className="p-2 text-emerald-300">1904</td></tr>
                  <tr><td className="p-2 font-sans">HND</td><td className="p-2">2003</td><td className="p-2 text-emerald-300">2115</td></tr>
                  <tr><td className="p-2 font-sans">LND</td><td className="p-2">2290</td><td className="p-2 text-emerald-300">2529</td></tr>
                  <tr><td className="p-2 font-sans">Delivered Packets</td><td className="p-2">5591</td><td className="p-2 text-emerald-300">9377</td></tr>
                  <tr><td className="p-2 font-sans">PDR</td><td className="p-2">100%</td><td className="p-2">100%</td></tr>
                  <tr><td className="p-2 font-sans">Energy / Delivered Pkt</td><td className="p-2">0.8943</td><td className="p-2 text-emerald-300">0.5332</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
