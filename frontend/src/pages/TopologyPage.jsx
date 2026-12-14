import { useMemo, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { SectionCard, StatusBadge } from '../components/ui';

export default function TopologyPage({ state, onChangeStrategy, busy }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const sensorMap = useMemo(() => {
    const map = {};
    for (const s of state.sensors) map[s.Sensor_ID] = s;
    return map;
  }, [state.sensors]);

  const routeMap = useMemo(() => {
    const map = {};
    for (const r of state.routes) map[r.Sensor_ID] = r;
    return map;
  }, [state.routes]);

  const highlightedPath = useMemo(() => {
    if (!selectedId) return new Set();
    const path = new Set();
    let curr = selectedId;
    const visited = new Set();
    while (curr && curr !== 'Base Station' && curr !== 'Unavailable' && !visited.has(curr)) {
      visited.add(curr);
      path.add(curr);
      curr = routeMap[curr]?.Next_Hop;
    }
    return path;
  }, [selectedId, routeMap]);

  const toSvg = (val) => 40 + val * 4.2; // maps 0..100 -> 40..460

  const statusColor = (status) => {
    if (status === 'Active') return '#10b981';
    if (status === 'Sleeping') return '#f59e0b';
    return '#f43f5e';
  };

  const activeSensor = hoveredId ? sensorMap[hoveredId] : selectedId ? sensorMap[selectedId] : null;
  const activeRoute = activeSensor ? routeMap[activeSensor.Sensor_ID] : null;

  return (
    <div className="space-y-6">
      <SectionCard
        title="Live Network Topology"
        subtitle="Actual sensor coordinates (0–100) and routing next-hop links to Base Station (50, 50)"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={state.strategy}
              onChange={(e) => onChangeStrategy(e.target.value)}
              disabled={busy}
              className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-200"
            >
              <option value="energy_aware">Energy-Aware Routing</option>
              <option value="nearest">Nearest Node Routing</option>
            </select>
            <button
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.25).toFixed(2)))}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setSelectedId(null);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
              title="Reset View"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        }
      >
        <div className="grid lg:grid-cols-4 gap-5">
          <div
            className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#050911] overflow-hidden relative select-none"
            onMouseDown={(e) => {
              setDragging(true);
              setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
            }}
            onMouseMove={(e) => {
              if (dragging) setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
            }}
            onMouseUp={() => setDragging(false)}
            onMouseLeave={() => setDragging(false)}
          >
            <svg viewBox="0 0 500 500" className="w-full h-[460px] cursor-grab active:cursor-grabbing">
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Grid */}
                {[0, 25, 50, 75, 100].map((v) => (
                  <g key={v}>
                    <line x1={toSvg(v)} y1={40} x2={toSvg(v)} y2={460} stroke="#1e293b" strokeWidth="0.6" />
                    <line x1={40} y1={toSvg(v)} x2={460} y2={toSvg(v)} stroke="#1e293b" strokeWidth="0.6" />
                  </g>
                ))}

                {/* Actual Routing Links */}
                {state.routes.map((r) => {
                  const src = sensorMap[r.Sensor_ID];
                  if (!src || !r.Next_Hop || r.Next_Hop === 'Unavailable') return null;
                  const dst =
                    r.Next_Hop === 'Base Station' ? { X: 50, Y: 50 } : sensorMap[r.Next_Hop];
                  if (!dst) return null;
                  const isHighlighted = highlightedPath.has(r.Sensor_ID);
                  return (
                    <line
                      key={r.Sensor_ID}
                      x1={toSvg(src.X)}
                      y1={toSvg(src.Y)}
                      x2={toSvg(dst.X)}
                      y2={toSvg(dst.Y)}
                      stroke={isHighlighted ? '#22d3ee' : '#10b981'}
                      strokeOpacity={selectedId ? (isHighlighted ? 0.95 : 0.15) : 0.45}
                      strokeWidth={isHighlighted ? 2.4 : 1.2}
                    />
                  );
                })}

                {/* Base Station at (50, 50) */}
                <g>
                  <circle cx={toSvg(50)} cy={toSvg(50)} r="15" fill="#06b6d4" fillOpacity="0.18" />
                  <rect
                    x={toSvg(50) - 6}
                    y={toSvg(50) - 6}
                    width="12"
                    height="12"
                    rx="2"
                    fill="#22d3ee"
                    stroke="#083344"
                    strokeWidth="1.5"
                  />
                  <text
                    x={toSvg(50)}
                    y={toSvg(50) + 20}
                    textAnchor="middle"
                    fill="#67e8f9"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    Base Station (50, 50)
                  </text>
                </g>

                {/* Sensor Nodes */}
                {state.sensors.map((s) => {
                  const cx = toSvg(s.X);
                  const cy = toSvg(s.Y);
                  const isSelected = selectedId === s.Sensor_ID || highlightedPath.has(s.Sensor_ID);
                  return (
                    <g
                      key={s.Sensor_ID}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredId(s.Sensor_ID)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId((prev) => (prev === s.Sensor_ID ? null : s.Sensor_ID));
                      }}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 7 : 5}
                        fill={statusColor(s.Status)}
                        stroke={isSelected ? '#ffffff' : '#0f172a'}
                        strokeWidth={isSelected ? 1.8 : 1}
                      />
                      <text
                        x={cx}
                        y={cy - 8}
                        textAnchor="middle"
                        fill="#cbd5e1"
                        fontSize="8"
                        fontFamily="monospace"
                      >
                        {s.Sensor_ID}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
              <p className="font-semibold text-slate-200">Legend</p>
              <div className="flex items-center gap-2 text-slate-300">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> Active Node
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Sleeping Node
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" /> Dead Node
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <span className="w-3 h-3 rounded-sm bg-cyan-400 inline-block" /> Base Station (50, 50)
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 space-y-2">
              <p className="font-semibold text-slate-200">Node Inspector</p>
              {!activeSensor ? (
                <p className="text-slate-400">
                  Hover or click any sensor node to inspect its coordinates, battery, and next-hop path.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-emerald-300 font-semibold">
                      {activeSensor.Sensor_ID}
                    </span>
                    <StatusBadge status={activeSensor.Status} />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Coords</span>
                    <span className="font-mono">({activeSensor.X}, {activeSensor.Y})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Battery</span>
                    <span className="font-mono">{Number(activeSensor.Battery).toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Next Hop</span>
                    <span className="font-mono text-cyan-300">{activeRoute?.Next_Hop || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Hop Distance</span>
                    <span className="font-mono">{activeRoute?.Hop_Distance ?? '—'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
