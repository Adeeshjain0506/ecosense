import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Cpu,
  Download,
  GitBranch,
  Home,
  LayoutDashboard,
  Menu,
  Network,
  Radio,
  Send,
  X,
  Zap,
} from 'lucide-react';
import { api } from './services/api';
import { ErrorBanner, LoadingState } from './components/ui';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import SensorManagementPage from './pages/SensorManagementPage';
import TopologyPage from './pages/TopologyPage';
import RoutingPage from './pages/RoutingPage';
import EnergyAnalyticsPage from './pages/EnergyAnalyticsPage';
import PacketAnalysisPage from './pages/PacketAnalysisPage';
import LifetimePage from './pages/LifetimePage';
import ComparisonPage from './pages/ComparisonPage';
import AlertsPage from './pages/AlertsPage';
import ReportsPage from './pages/ReportsPage';
import AboutPage from './pages/AboutPage';

const NAV_ITEMS = [
  { id: 'landing', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Main Dashboard', icon: LayoutDashboard },
  { id: 'sensors', label: 'Sensor Management', icon: Cpu },
  { id: 'topology', label: 'Network Topology', icon: Network },
  { id: 'routing', label: 'Smart Routing', icon: GitBranch },
  { id: 'energy', label: 'Energy Analytics', icon: Zap },
  { id: 'packets', label: 'Packet Transmission', icon: Send },
  { id: 'lifetime', label: 'Network Lifetime', icon: Activity },
  { id: 'compare', label: 'Algorithm Comparison', icon: BarChart3 },
  { id: 'alerts', label: 'Environmental Alerts', icon: AlertTriangle },
  { id: 'reports', label: 'Reports & Exports', icon: Download },
  { id: 'about', label: 'About & Benchmarks', icon: BookOpen },
];

export default function App() {
  const [page, setPage] = useState('landing');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const fetchState = async () => {
    try {
      setError('');
      const data = await api.getState();
      setState(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to EcoSense backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  const runAction = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const res = await fn();
      if (res && res.sensors) setState(res);
      return res;
    } catch (err) {
      setError(err.message || 'Operation failed.');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const handleChangeStrategy = async (strategy) => {
    await runAction(async () => {
      const res = await api.setStrategy(strategy);
      setState((prev) => ({ ...prev, strategy: res.strategy, routes: res.routes }));
    });
  };

  const handleEvaluateAlerts = async (thresholds) => {
    await runAction(async () => {
      const res = await api.evaluateAlerts(thresholds);
      setState((prev) => ({
        ...prev,
        alerts: res.alerts,
        alert_summary: res.alert_summary,
        thresholds: res.thresholds,
      }));
    });
  };

  const renderPage = () => {
    if (page === 'landing') return <LandingPage onLaunch={() => setPage('dashboard')} />;
    if (loading) return <LoadingState label="Connecting to EcoSense simulation engine..." />;
    if (!state) {
      return (
        <div className="py-12 text-center text-xs text-slate-400">
          Backend unavailable. Start FastAPI on port 8000 and refresh.
        </div>
      );
    }

    switch (page) {
      case 'dashboard':
        return (
          <DashboardPage
            state={state}
            onRunPackets={() => runAction(() => api.runPacketSimulation())}
            onRunEnergyCycle={() => runAction(() => api.runEnergyCycle())}
            busy={busy}
          />
        );
      case 'sensors':
        return (
          <SensorManagementPage
            state={state}
            onGenerate={(n, seed) => runAction(() => api.generateNetwork(n, seed))}
            onReset={() => runAction(() => api.resetNetwork())}
            busy={busy}
          />
        );
      case 'topology':
        return <TopologyPage state={state} onChangeStrategy={handleChangeStrategy} busy={busy} />;
      case 'routing':
        return <RoutingPage state={state} onChangeStrategy={handleChangeStrategy} busy={busy} />;
      case 'energy':
        return (
          <EnergyAnalyticsPage
            state={state}
            onRunEnergyCycle={() => runAction(() => api.runEnergyCycle())}
            onCompareEnergy={(rounds) => runAction(() => api.compareEnergy(rounds))}
            busy={busy}
          />
        );
      case 'packets':
        return (
          <PacketAnalysisPage
            state={state}
            onRunPackets={() => runAction(() => api.runPacketSimulation())}
            busy={busy}
          />
        );
      case 'lifetime':
        return (
          <LifetimePage
            onCompareRouting={(rounds) => runAction(() => api.compareRouting(rounds))}
            busy={busy}
          />
        );
      case 'compare':
        return (
          <ComparisonPage
            state={state}
            onGenerate={(n, seed) => runAction(() => api.generateNetwork(n, seed))}
            onCompareRouting={(rounds) => runAction(() => api.compareRouting(rounds))}
            onCompareEnergy={(rounds) => runAction(() => api.compareEnergy(rounds))}
            busy={busy}
          />
        );
      case 'alerts':
        return <AlertsPage state={state} onEvaluateAlerts={handleEvaluateAlerts} busy={busy} />;
      case 'reports':
        return <ReportsPage />;
      case 'about':
        return <AboutPage />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#060b14] text-slate-100">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-800/80 bg-[#080e1a] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-white">EcoSense</span>
              <span className="block text-[10px] text-slate-400 font-mono">WSN SIMULATOR</span>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setPage(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-500">
          Software Simulation • {state?.number_of_nodes ?? 20} Nodes
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between px-4 lg:px-8 py-3 border-b border-slate-800/80 bg-[#060b14]/85 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-slate-300">
              {NAV_ITEMS.find((n) => n.id === page)?.label}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-slate-400 font-mono">
              {state ? `${state.summary.Active_Nodes}/${state.summary.Total_Nodes} Active` : 'Connecting'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-5">
          <ErrorBanner message={error} onDismiss={() => setError('')} />
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
