import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  Cpu,
  GitBranch,
  Layers,
  Radio,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

const HERO_NODES = [
  { id: 'S1', x: 75, y: 70 },
  { id: 'S2', x: 140, y: 45 },
  { id: 'S3', x: 245, y: 60 },
  { id: 'S4', x: 270, y: 140 },
  { id: 'S5', x: 225, y: 215 },
  { id: 'S6', x: 115, y: 210 },
  { id: 'S7', x: 55, y: 145 },
  { id: 'S8', x: 170, y: 120 },
];

export default function LandingPage({ onLaunch }) {
  return (
    <div className="space-y-12 pb-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-br from-slate-900 via-[#0a1424] to-emerald-950/30 p-8 md:p-12">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Sparkles className="w-3.5 h-3.5" />
              Software-Based WSN Simulation Platform
            </div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white leading-tight">
              EcoSense
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 text-2xl md:text-3xl mt-2">
                Sustainable Wireless Sensor Network Simulator
              </span>
            </h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-xl">
              Simulate virtual wireless sensor networks, model sensing, transmission, reception, and
              sleep energy consumption, and compare Nearest Node vs. Energy-Aware Routing to maximize
              network lifetime and packet delivery efficiency.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={onLaunch}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold px-6 py-3 text-sm transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                Launch Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-400">
                10–100 Virtual Nodes • SQLite Persistence • CSV Exports
              </span>
            </div>
          </motion.div>

          {/* Animated WSN Topology Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2 px-1">
              <span className="font-mono">LIVE TOPOLOGY PREVIEW (SIMULATED)</span>
              <span className="text-emerald-400">● Energy-Aware</span>
            </div>
            <svg viewBox="0 0 320 260" className="w-full h-60">
              {/* Links to Base Station (160,130) */}
              {HERO_NODES.map((n, idx) => (
                <motion.line
                  key={n.id}
                  x1={n.x}
                  y1={n.y}
                  x2={idx % 2 === 0 ? 160 : HERO_NODES[7].x}
                  y2={idx % 2 === 0 ? 130 : HERO_NODES[7].y}
                  stroke="#10b981"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, delay: idx * 0.08 }}
                />
              ))}
              {/* Base Station */}
              <circle cx="160" cy="130" r="16" fill="#06b6d4" fillOpacity="0.18" />
              <circle cx="160" cy="130" r="7" fill="#22d3ee" />
              <text x="160" y="153" textAnchor="middle" fill="#67e8f9" fontSize="10" fontFamily="monospace">
                BS (50,50)
              </text>
              {/* Sensor Nodes */}
              {HERO_NODES.map((n, idx) => (
                <g key={n.id}>
                  <motion.circle
                    cx={n.x}
                    cy={n.y}
                    r="6"
                    fill={idx === 5 ? '#f59e0b' : '#10b981'}
                    animate={{ scale: [1, 1.18, 1] }}
                    transition={{ repeat: Infinity, duration: 2.5, delay: idx * 0.2 }}
                  />
                  <text
                    x={n.x}
                    y={n.y - 10}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {n.id}
                  </text>
                </g>
              ))}
            </svg>
          </motion.div>
        </div>
      </section>

      {/* Key Features */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            icon: Radio,
            title: 'Virtual Sensor Network',
            desc: 'Generate 10 to 100 virtual nodes with X/Y coordinates, temperature, humidity, air quality, and battery state.',
          },
          {
            icon: GitBranch,
            title: 'Dual Routing Strategies',
            desc: 'Switch between Nearest Node Routing and Energy-Aware Routing with distance-squared TX energy modeling.',
          },
          {
            icon: BatteryCharging,
            title: '4-State Energy Model',
            desc: 'Tracks Sensing, Transmission, Reception, and Sleep energy with verified battery conservation.',
          },
          {
            icon: Activity,
            title: 'Network Lifetime (FND/HND/LND)',
            desc: 'Simulate up to 3,000+ rounds to measure First Node Dead, Half Nodes Dead, and Last Node Dead.',
          },
          {
            icon: ShieldAlert,
            title: 'Environmental Alerts & SQLite',
            desc: 'Configure temperature, humidity, and air quality thresholds and persist alert history in SQLite.',
          },
          {
            icon: Layers,
            title: 'CSV Reports & Analytics',
            desc: 'Export sensor data, routing tables, packet logs, energy comparisons, and lifetime histories.',
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-5 hover:border-emerald-500/30 transition-colors"
          >
            <f.icon className="w-5 h-5 text-emerald-400 mb-3" />
            <h3 className="text-sm font-semibold text-slate-100">{f.title}</h3>
            <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Routing & Tech Stack */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            Routing & Energy Optimization
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-200">Nearest Node Routing</strong> selects the closest
            eligible next-hop node that is nearer to the Base Station.{' '}
            <strong className="text-emerald-300">Energy-Aware Routing</strong> evaluates estimated
            transmission energy (<code className="text-cyan-300">Etx = Ebase + Eamp × d²</code>),
            reception cost, and candidate relay battery levels to prevent early node depletion.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-6 space-y-3">
          <h3 className="text-base font-semibold text-slate-100">Technology Stack</h3>
          <div className="flex flex-wrap gap-2">
            {[
              'Python 3',
              'FastAPI',
              'Pandas',
              'NumPy',
              'SQLite',
              'React.js',
              'Vite',
              'Tailwind CSS',
              'Recharts',
              'Framer Motion',
            ].map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-1 rounded-md text-xs font-mono bg-slate-800/80 text-slate-300 border border-slate-700/60"
              >
                {tech}
              </span>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Note: All sensor readings and network transmissions are software-simulated. No physical
            hardware or live external APIs are connected.
          </p>
        </div>
      </section>
    </div>
  );
}
