import { useEffect, useState } from 'react';
import { AlertTriangle, Database, Save, ShieldAlert } from 'lucide-react';
import { KpiCard, SectionCard, StatusBadge } from '../components/ui';
import { api } from '../services/api';

export default function AlertsPage({ state, onEvaluateAlerts, busy }) {
  const [thresholds, setThresholds] = useState(state.thresholds);
  const [history, setHistory] = useState([]);
  const [saveMsg, setSaveMsg] = useState('');

  const loadHistory = async () => {
    try {
      const res = await api.getAlertHistory(200);
      setHistory(res.history || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleSave = async () => {
    setSaveMsg('');
    const res = await api.saveAlerts();
    setSaveMsg(`Saved ${res.saved_count} alert(s) to SQLite.`);
    await loadHistory();
  };

  const { alert_summary, alerts } = state;

  return (
    <div className="space-y-6">
      <SectionCard
        title="Environmental Threshold Configuration"
        subtitle="Evaluate simulated readings using alerts.py and persist history to SQLite"
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {[
            ['Max Temperature (°C)', 'temperature_limit'],
            ['Min Humidity (%)', 'humidity_min'],
            ['Max Humidity (%)', 'humidity_max'],
            ['Air Quality Limit', 'air_quality_limit'],
          ].map(([label, key]) => (
            <div key={key}>
              <label className="block text-xs text-slate-400 mb-1">{label}</label>
              <input
                type="number"
                step="0.5"
                value={thresholds[key]}
                onChange={(e) => setThresholds((t) => ({ ...t, [key]: Number(e.target.value) }))}
                className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs font-mono text-slate-200"
              />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onEvaluateAlerts(thresholds)}
            disabled={busy}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
          >
            Evaluate Thresholds
          </button>
          <button
            onClick={handleSave}
            disabled={busy || alerts.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Alerts to SQLite
          </button>
          {saveMsg && <span className="text-xs text-emerald-400">{saveMsg}</span>}
        </div>
      </SectionCard>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Alerts" value={alert_summary.Total_Alerts ?? 0} icon={AlertTriangle} accent="amber" />
        <KpiCard title="Affected Nodes" value={alert_summary.Affected_Nodes ?? 0} icon={ShieldAlert} accent="cyan" />
        <KpiCard title="High Severity" value={alert_summary.High_Alerts ?? 0} icon={ShieldAlert} accent="rose" />
        <KpiCard title="Warning Alerts" value={alert_summary.Warning_Alerts ?? 0} icon={AlertTriangle} accent="amber" />
      </div>

      <SectionCard title="Active Environmental Alerts">
        {alerts.length === 0 ? (
          <p className="text-xs text-slate-400">No alerts triggered under current thresholds.</p>
        ) : (
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                <tr>
                  <th className="py-2 pr-3">Sensor ID</th>
                  <th className="py-2 pr-3">Parameter</th>
                  <th className="py-2 pr-3">Current Value</th>
                  <th className="py-2 pr-3">Threshold</th>
                  <th className="py-2 pr-3">Severity</th>
                  <th className="py-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {alerts.map((a, idx) => (
                  <tr key={idx} className="text-slate-300">
                    <td className="py-2 pr-3 font-mono text-emerald-300">{a.Sensor_ID}</td>
                    <td className="py-2 pr-3">{a.Parameter}</td>
                    <td className="py-2 pr-3 font-mono">{a.Current_Value}</td>
                    <td className="py-2 pr-3 font-mono text-slate-400">{a.Threshold}</td>
                    <td className="py-2 pr-3">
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

      <SectionCard
        title="SQLite Alert History"
        subtitle="Persisted records from database/ecosense.db"
        action={<Database className="w-4 h-4 text-cyan-400" />}
      >
        {history.length === 0 ? (
          <p className="text-xs text-slate-400">No saved alert history in SQLite yet.</p>
        ) : (
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 sticky top-0 bg-slate-900">
                <tr>
                  <th className="py-2 pr-3">Recorded At</th>
                  <th className="py-2 pr-3">Sensor</th>
                  <th className="py-2 pr-3">Parameter</th>
                  <th className="py-2 pr-3">Value</th>
                  <th className="py-2 pr-3">Severity</th>
                  <th className="py-2">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {history.map((h) => (
                  <tr key={h.id} className="text-slate-300">
                    <td className="py-2 pr-3 font-mono text-slate-400">{h.recorded_at}</td>
                    <td className="py-2 pr-3 font-mono text-emerald-300">{h.sensor_id}</td>
                    <td className="py-2 pr-3">{h.parameter}</td>
                    <td className="py-2 pr-3 font-mono">{h.current_value}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={h.severity} />
                    </td>
                    <td className="py-2 text-slate-400">{h.message}</td>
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
