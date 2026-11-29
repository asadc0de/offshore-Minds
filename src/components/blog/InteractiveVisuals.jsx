import { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  SlidersHorizontal,
  MapPin,
} from 'lucide-react';
import EChartBox from './EChartBox';

const PALETTE = ['#5D5CDE', '#005DE4', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

/* ── 1. Animated Bar Chart Race ─────────────────────────────────────────────── */
export const BarChartRace = ({ chartData }) => {
  const frames = chartData.frames || ['2022', '2023', '2024', '2025', '2026'];
  const items = chartData.data || [];
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 1400);
    return () => clearInterval(id);
  }, [playing, frames.length]);

  const ranked = useMemo(() => {
    const list = items.map((item, idx) => ({
      name: item.name,
      value: Number(item.values?.[frameIdx] ?? 0),
      color: PALETTE[idx % PALETTE.length],
    }));
    list.sort((a, b) => b.value - a.value);
    return list;
  }, [items, frameIdx]);

  const maxVal = Math.max(...ranked.map((r) => r.value), 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="px-3 py-1.5 rounded-lg bg-bloom-primary text-white text-xs font-bold flex items-center gap-1.5"
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFrameIdx(0);
              setPlaying(true);
            }}
            className="p-1.5 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-gray-300"
            title="Restart"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {frames.map((f, idx) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setPlaying(false);
                setFrameIdx(idx);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                idx === frameIdx
                  ? 'bg-bloom-primary text-white'
                  : 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-gray-400'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 py-2">
        {ranked.map((row) => (
          <div key={row.name} className="space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-800 dark:text-white">{row.name}</span>
              <span className="text-bloom-primary font-bold">{row.value}</span>
            </div>
            <div className="h-6 rounded-lg bg-slate-200/70 dark:bg-white/5 overflow-hidden">
              <div
                className="h-full rounded-lg transition-all duration-700 ease-out"
                style={{
                  width: `${Math.max((row.value / maxVal) * 100, 4)}%`,
                  backgroundColor: row.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 2. Motion Bubble Chart ─────────────────────────────────────────────────── */
export const MotionBubbleChart = ({ chartData, isDark }) => {
  const frames = chartData.frames || ['2022', '2023', '2024', '2025', '2026'];
  const items = chartData.data || [];
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 1500);
    return () => clearInterval(id);
  }, [playing, frames.length]);

  const textColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';

  const option = useMemo(() => {
    return {
      tooltip: {
        trigger: 'item',
        formatter: (p) =>
          `<b>${p.seriesName}</b> (${frames[frameIdx]})<br/>X: ${p.value[0]} · Y: ${p.value[1]} · Size: ${p.value[2]}`,
      },
      grid: { top: 24, right: 24, bottom: 36, left: 44 },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridColor } },
        axisLabel: { color: textColor },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridColor } },
        axisLabel: { color: textColor },
      },
      legend: {
        top: 0,
        textStyle: { color: textColor, fontSize: 11 },
      },
      series: items.map((item, idx) => {
        const pt = item.points?.[frameIdx] || [5, 5, 25];
        return {
          name: item.name,
          type: 'scatter',
          symbolSize: Math.max(18, Math.min(70, Number(pt[2]) || 30)),
          data: [pt],
          itemStyle: {
            color: PALETTE[idx % PALETTE.length],
            opacity: 0.85,
          },
          animationDurationUpdate: 600,
        };
      }),
    };
  }, [items, frameIdx, frames, gridColor, textColor]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="px-3 py-1.5 rounded-lg bg-bloom-primary text-white text-xs font-bold flex items-center gap-1.5"
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            <span>{playing ? 'Pause' : 'Play'}</span>
          </button>
          <span className="text-xs font-bold text-bloom-primary px-2">
            Period: {frames[frameIdx]}
          </span>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {frames.map((f, idx) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setPlaying(false);
                setFrameIdx(idx);
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                idx === frameIdx
                  ? 'bg-bloom-primary text-white'
                  : 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-gray-400'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <EChartBox option={option} height={310} />
    </div>
  );
};

/* ── 3. Interactive Flowchart ───────────────────────────────────────────────── */
export const FlowchartVisual = ({ chartData }) => {
  const steps = Array.isArray(chartData.data) ? chartData.data : [];
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {steps.map((step, idx) => {
          const active = idx === activeIdx;
          return (
            <div key={step.id || idx} className="flex items-center gap-3 flex-1">
              <button
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  active
                    ? 'bg-bloom-primary text-white border-bloom-primary shadow-lg shadow-bloom-primary/25'
                    : 'bg-white dark:bg-white/5 text-slate-800 dark:text-white border-slate-200 dark:border-white/10 hover:border-bloom-primary/40'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider opacity-75 mb-1">
                  Step {idx + 1}
                </div>
                <div className="font-bold text-sm">{step.label}</div>
              </button>
              {idx < steps.length - 1 && (
                <ArrowRight size={18} className="hidden md:block shrink-0 text-bloom-primary" />
              )}
            </div>
          );
        })}
      </div>

      {steps[activeIdx] && (
        <div className="p-4 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm text-slate-600 dark:text-gray-300">
          <span className="font-bold text-bloom-primary">{steps[activeIdx].label}: </span>
          {steps[activeIdx].detail}
        </div>
      )}
    </div>
  );
};

/* ── 4. Interactive Decision Tree ───────────────────────────────────────────── */
export const DecisionTreeVisual = ({ chartData }) => {
  const root = chartData.data || {};
  const [path, setPath] = useState([]);

  let current = root;
  for (const dir of path) {
    if (current?.[dir]) current = current[dir];
  }

  const outcomeIcon =
    current.outcome === 'approve' ? (
      <CheckCircle2 className="text-emerald-500" size={22} />
    ) : current.outcome === 'review' ? (
      <AlertTriangle className="text-amber-500" size={22} />
    ) : current.outcome === 'reject' ? (
      <XCircle className="text-rose-500" size={22} />
    ) : null;

  return (
    <div className="space-y-5 py-2">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setPath([])}
            className="px-2.5 py-1 rounded-md bg-bloom-primary/15 text-bloom-primary font-bold"
          >
            Start
          </button>
          {path.map((p, idx) => (
            <span key={idx} className="flex items-center gap-1.5 text-slate-500 dark:text-gray-400">
              <ChevronRight size={13} />
              <button
                type="button"
                onClick={() => setPath(path.slice(0, idx + 1))}
                className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 font-bold uppercase"
              >
                {p}
              </button>
            </span>
          ))}
        </div>
        {path.length > 0 && (
          <button
            type="button"
            onClick={() => setPath([])}
            className="text-xs font-bold text-bloom-primary flex items-center gap-1"
          >
            <RotateCcw size={12} /> Reset
          </button>
        )}
      </div>

      {/* Current Node */}
      <div className="p-6 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-4">
        <div className="flex items-center gap-3">
          {outcomeIcon}
          <div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">{current.label}</h4>
            {current.detail && (
              <p className="text-sm text-slate-600 dark:text-gray-300 mt-1">{current.detail}</p>
            )}
          </div>
        </div>

        {(current.yes || current.no) && (
          <div className="flex flex-wrap gap-3 pt-2">
            {current.yes && (
              <button
                type="button"
                onClick={() => setPath([...path, 'yes'])}
                className="px-5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold"
              >
                Yes → {current.yes.label}
              </button>
            )}
            {current.no && (
              <button
                type="button"
                onClick={() => setPath([...path, 'no'])}
                className="px-5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-500/30 text-xs font-bold"
              >
                No → {current.no.label}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ── 5. Interactive Mind Map & Collapsible Tree ─────────────────────────────── */
const TreeNode = ({ node, depth = 0, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;

  return (
    <div className={depth > 0 ? 'ml-5 pl-4 border-l border-bloom-primary/30 mt-2' : ''}>
      <button
        type="button"
        onClick={() => hasChildren && setOpen((o) => !o)}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
          depth === 0
            ? 'bg-bloom-primary text-white border-bloom-primary shadow-md'
            : 'bg-white dark:bg-white/5 text-slate-800 dark:text-white border-slate-200 dark:border-white/10 hover:border-bloom-primary/40'
        }`}
      >
        {hasChildren && (open ? <ChevronDown size={14} /> : <ChevronRight size={14} />)}
        <span>{node.name}</span>
        {node.tag && (
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] ${
              depth === 0
                ? 'bg-white/20 text-white'
                : 'bg-bloom-primary/15 text-bloom-primary dark:text-bloom-secondary'
            }`}
          >
            {node.tag}
          </span>
        )}
      </button>

      {hasChildren && open && (
        <div className="space-y-1.5">
          {node.children.map((child, idx) => (
            <TreeNode key={`${child.name}-${idx}`} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export const InteractiveMindMap = ({ chartData }) => {
  const root = chartData.data || {};
  return (
    <div className="overflow-auto max-h-[340px] py-2 pr-2">
      <TreeNode node={root} depth={0} defaultOpen />
    </div>
  );
};

/* ── 6. Interactive Timeline ────────────────────────────────────────────────── */
export const InteractiveTimeline = ({ chartData }) => {
  const events = Array.isArray(chartData.data) ? chartData.data : [];
  const [active, setActive] = useState(0);

  return (
    <div className="space-y-4 py-2">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {events.map((ev, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActive(idx)}
            className={`text-left p-4 rounded-2xl border transition-all ${
              active === idx
                ? 'bg-bloom-primary text-white border-bloom-primary shadow-lg shadow-bloom-primary/25'
                : 'bg-white dark:bg-white/5 text-slate-800 dark:text-white border-slate-200 dark:border-white/10 hover:border-bloom-primary/40'
            }`}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">
              {ev.period} · {ev.tag}
            </div>
            <div className="font-bold text-sm mt-1">{ev.title}</div>
          </button>
        ))}
      </div>

      {events[active] && (
        <div className="p-5 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <div className="text-xs font-bold text-bloom-primary uppercase tracking-wider">
            {events[active].period} — {events[active].tag}
          </div>
          <h4 className="font-bold text-base text-slate-900 dark:text-white mt-1">
            {events[active].title}
          </h4>
          <p className="text-sm text-slate-600 dark:text-gray-300 mt-1.5">
            {events[active].summary}
          </p>
        </div>
      )}
    </div>
  );
};

/* ── 7. Word Cloud ──────────────────────────────────────────────────────────── */
export const WordCloudVisual = ({ chartData }) => {
  const words = Array.isArray(chartData.data) ? chartData.data : [];
  const [selected, setSelected] = useState(null);
  const max = Math.max(...words.map((w) => Number(w.value) || 1), 1);

  return (
    <div className="space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-center gap-3 p-6 rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 min-h-[250px]">
        {words.map((w, idx) => {
          const ratio = (Number(w.value) || 1) / max;
          const fontSize = Math.round(13 + ratio * 22);
          const color = PALETTE[idx % PALETTE.length];
          return (
            <button
              key={w.name}
              type="button"
              onClick={() => setSelected(w)}
              style={{ fontSize: `${fontSize}px`, color }}
              className={`font-bold px-2 py-1 rounded-lg transition-transform hover:scale-110 ${
                selected?.name === w.name ? 'bg-bloom-primary/15 ring-1 ring-bloom-primary' : ''
              }`}
            >
              {w.name}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="text-center text-xs text-slate-600 dark:text-gray-300">
          Selected: <strong className="text-bloom-primary">{selected.name}</strong> — Weight / Score:{' '}
          <strong>{selected.value}</strong>
        </div>
      )}
    </div>
  );
};

/* ── 8. Choropleth & Drill-Down Regional Map ────────────────────────────────── */
export const ChoroplethDrilldownMap = ({ chartData }) => {
  const regions = Array.isArray(chartData.data) ? chartData.data : [];
  const [selectedRegion, setSelectedRegion] = useState(regions[0]?.name || null);
  const activeRegion = regions.find((r) => r.name === selectedRegion) || regions[0];

  const getHeatBg = (val) => {
    if (val >= 90) return 'bg-bloom-primary text-white border-bloom-primary';
    if (val >= 75) return 'bg-bloom-primary/70 text-white border-bloom-primary/70';
    return 'bg-bloom-primary/35 text-slate-900 dark:text-white border-bloom-primary/40';
  };

  return (
    <div className="grid md:grid-cols-2 gap-4 py-2">
      <div className="grid grid-cols-2 gap-3">
        {regions.map((reg) => (
          <button
            key={reg.name}
            type="button"
            onClick={() => setSelectedRegion(reg.name)}
            className={`p-4 rounded-2xl border text-left transition-all hover:scale-[1.02] ${getHeatBg(
              reg.value
            )} ${selectedRegion === reg.name ? 'ring-2 ring-amber-400' : ''}`}
          >
            <div className="flex items-center justify-between text-xs font-bold opacity-85">
              <span>{reg.name}</span>
              <MapPin size={14} />
            </div>
            <div className="text-2xl font-bold mt-2">{reg.value}</div>
            <div className="text-[11px] opacity-85 mt-1">
              {reg.deals} deals · Avg Cap {reg.avgCap}
            </div>
          </button>
        ))}
      </div>

      {activeRegion && (
        <div className="p-5 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-base text-slate-900 dark:text-white">
              {activeRegion.name} — Market Drill-Down
            </h4>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-bloom-primary/15 text-bloom-primary">
              Index {activeRegion.value}
            </span>
          </div>
          <div className="space-y-2.5">
            {(activeRegion.markets || []).map((m) => (
              <div
                key={m.name}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 text-xs"
              >
                <span className="font-semibold text-slate-800 dark:text-white">{m.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-emerald-500 font-bold">{m.growth}</span>
                  <span className="font-bold text-bloom-primary">{m.value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ── 9. Filterable Dashboard ────────────────────────────────────────────────── */
export const FilterableDashboard = ({ chartData, isDark }) => {
  const filters = chartData.filters || ['All'];
  const rows = Array.isArray(chartData.data) ? chartData.data : [];
  const [activeFilter, setActiveFilter] = useState('All');

  const filtered = useMemo(
    () => (activeFilter === 'All' ? rows : rows.filter((r) => r.category === activeFilter)),
    [rows, activeFilter]
  );

  const avgOcc = filtered.length
    ? (filtered.reduce((s, r) => s + Number(r.occupancy || 0), 0) / filtered.length).toFixed(1)
    : '0';
  const totalNoi = filtered.reduce((s, r) => s + Number(r.noi || 0), 0);

  const textColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';

  const option = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      grid: { top: 20, right: 20, bottom: 30, left: 50 },
      xAxis: {
        type: 'category',
        data: filtered.map((r) => r.name),
        axisLabel: { color: textColor, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: gridColor } },
        axisLabel: { color: textColor, fontSize: 11 },
      },
      series: [
        {
          name: 'NOI ($K)',
          type: 'bar',
          data: filtered.map((r) => r.noi),
          itemStyle: { color: '#5D5CDE', borderRadius: [6, 6, 0, 0] },
        },
      ],
    }),
    [filtered, gridColor, textColor]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                activeFilter === f
                  ? 'bg-bloom-primary text-white'
                  : 'bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-gray-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-4 text-xs">
          <span>
            Assets: <strong className="text-bloom-primary">{filtered.length}</strong>
          </span>
          <span>
            Avg Occ: <strong className="text-emerald-500">{avgOcc}%</strong>
          </span>
          <span>
            Total NOI: <strong className="text-bloom-primary">${totalNoi.toLocaleString()}K</strong>
          </span>
        </div>
      </div>
      <EChartBox option={option} height={260} />
    </div>
  );
};

/* ── 10. Slider-Controlled Calculator ───────────────────────────────────────── */
export const SliderCalculator = ({ chartData }) => {
  const sliders = chartData.sliders || [];
  const [values, setValues] = useState(() =>
    sliders.reduce((acc, s) => ({ ...acc, [s.id]: s.defaultValue }), {})
  );

  const grossRent = Number(values.grossRent ?? 1500);
  const opExRatio = Number(values.opExRatio ?? 35);
  const purchasePrice = Math.max(Number(values.purchasePrice ?? 18000), 1);

  const opEx = Math.round((grossRent * opExRatio) / 100);
  const noi = grossRent - opEx;
  const capRate = ((noi / purchasePrice) * 100).toFixed(2);

  return (
    <div className="grid md:grid-cols-2 gap-6 py-2 items-center">
      <div className="space-y-4">
        {sliders.map((s) => (
          <div key={s.id} className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                <SlidersHorizontal size={12} className="text-bloom-primary" />
                {s.label}
              </span>
              <span className="text-bloom-primary font-bold">{values[s.id]}</span>
            </div>
            <input
              type="range"
              min={s.min}
              max={s.max}
              step={s.step || 1}
              value={values[s.id]}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, [s.id]: Number(e.target.value) }))
              }
              className="w-full accent-bloom-primary cursor-pointer"
            />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-gray-400">Net Operating Income</div>
          <div className="text-2xl font-bold text-bloom-primary mt-1">${noi.toLocaleString()}K</div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10">
          <div className="text-xs text-slate-500 dark:text-gray-400">Implied Cap Rate</div>
          <div className="text-2xl font-bold text-emerald-500 mt-1">{capRate}%</div>
        </div>
        <div className="col-span-2 p-4 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span>NOI vs. Operating Expense</span>
            <span>OpEx: ${opEx.toLocaleString()}K</span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden flex">
            <div
              className="bg-emerald-500 transition-all"
              style={{ width: `${100 - opExRatio}%` }}
            />
            <div className="bg-rose-400 transition-all" style={{ width: `${opExRatio}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};
