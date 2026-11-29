import { useState, useMemo, useEffect } from 'react';
import { X, Plus, Trash2, Eye, Search, Sparkles, Code2, Table2 } from 'lucide-react';
import { ChartCard } from '../blog/BlogRenderer';
import {
  CHART_CATEGORIES,
  CHART_TYPES,
  getChartTypeMeta,
  getChartTemplate,
} from '../../data/chartTemplates';

const ChartModal = ({ isOpen, onClose, onInsert, editingData = null }) => {
  const [chartType, setChartType] = useState('bar');
  const [category, setCategory] = useState('all');
  const [typeSearch, setTypeSearch] = useState('');
  const [title, setTitle] = useState('');
  const [series, setSeries] = useState([{ name: 'Value', type: 'bar', yAxisId: 'left' }]);
  const [dataPoints, setDataPoints] = useState([{ name: '', values: { Value: '' } }]);
  const [isStacked, setIsStacked] = useState(false);

  // JSON config state for advanced / interactive visual types
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState('');

  const typeMeta = useMemo(() => getChartTypeMeta(chartType), [chartType]);
  const isTabular = typeMeta.editorMode === 'tabular';

  // Load editingData or reset when modal opens
  useEffect(() => {
    if (!isOpen) return;

    if (editingData) {
      const nextType = editingData.type || 'bar';
      const meta = getChartTypeMeta(nextType);
      setChartType(nextType);
      setTitle(editingData.title || '');
      setIsStacked(Boolean(editingData.isStacked));

      if (meta.editorMode === 'tabular' && Array.isArray(editingData.data)) {
        const firstPoint = editingData.data[0];
        const detectedKeys = firstPoint
          ? Object.keys(firstPoint).filter((k) => k !== 'name' && k !== 'isTotal')
          : ['Value'];
        const config = editingData.seriesConfig || {};
        setSeries(
          detectedKeys.map((k) => ({
            name: k,
            type: config[k]?.type || nextType || 'bar',
            yAxisId: config[k]?.yAxisId || 'left',
          }))
        );
        setDataPoints(
          editingData.data.length > 0
            ? editingData.data.map((p) => {
                const values = {};
                detectedKeys.forEach((s) => {
                  values[s] = String(p[s] ?? '');
                });
                return { name: p.name, values };
              })
            : [{ name: '', values: detectedKeys.reduce((acc, s) => ({ ...acc, [s]: '' }), {}) }]
        );
      } else {
        setJsonText(JSON.stringify(editingData, null, 2));
        setJsonError('');
      }
    } else {
      const tpl = getChartTemplate('bar');
      setChartType('bar');
      setTitle(tpl.title);
      setSeries([{ name: 'Value', type: 'bar', yAxisId: 'left' }]);
      setDataPoints(tpl.data.map((d) => ({ name: d.name, values: { Value: String(d.Value) } })));
      setIsStacked(false);
      setJsonText('');
      setJsonError('');
    }
  }, [editingData, isOpen]);

  const handleSelectType = (nextType) => {
    setChartType(nextType);
    const meta = getChartTypeMeta(nextType);
    const tpl = getChartTemplate(nextType);

    if (meta.editorMode === 'tabular') {
      setTitle(tpl.title || '');
      setIsStacked(Boolean(tpl.isStacked || nextType === 'stacked-bar'));
      const first = tpl.data?.[0];
      const keys = first ? Object.keys(first).filter((k) => k !== 'name' && k !== 'isTotal') : ['Value'];
      setSeries(keys.map((k) => ({ name: k, type: nextType, yAxisId: 'left' })));
      setDataPoints(
        (tpl.data || []).map((p) => ({
          name: p.name,
          values: keys.reduce((acc, k) => ({ ...acc, [k]: String(p[k] ?? '') }), {}),
        }))
      );
    } else {
      setTitle(tpl.title || '');
      setJsonText(JSON.stringify(tpl, null, 2));
      setJsonError('');
    }
  };

  const filteredTypes = useMemo(() => {
    const q = typeSearch.trim().toLowerCase();
    return CHART_TYPES.filter((t) => {
      const matchCat = category === 'all' || t.category === category;
      const matchSearch = !q || t.label.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [category, typeSearch]);

  const currentChartData = useMemo(() => {
    if (!isTabular) {
      try {
        const parsed = jsonText ? JSON.parse(jsonText) : getChartTemplate(chartType);
        return {
          ...parsed,
          type: chartType,
          title: title || parsed.title || 'Preview Visual',
        };
      } catch {
        return getChartTemplate(chartType);
      }
    }

    const validData = dataPoints.filter(
      (p) => p.name.trim() !== '' || Object.values(p.values).some((v) => String(v).trim() !== '')
    );
    const seriesConfig = {};
    series.forEach((s) => {
      seriesConfig[s.name] = { type: s.type, yAxisId: s.yAxisId };
    });

    return {
      type: chartType,
      title: title || 'Preview Chart',
      isStacked: isStacked || chartType === 'stacked-bar',
      seriesConfig,
      data: validData.map((p) => {
        const point = { name: p.name };
        series.forEach((s) => {
          point[s.name] = Number(p.values[s.name]) || 0;
        });
        return point;
      }),
    };
  }, [isTabular, jsonText, chartType, title, dataPoints, series, isStacked]);

  if (!isOpen) return null;

  const handleAddSeries = () => {
    const newSeriesName = window.prompt('Enter new series name:', `Series ${series.length + 1}`);
    if (!newSeriesName || newSeriesName.trim() === '') return;
    if (series.some((s) => s.name === newSeriesName.trim())) {
      alert('This series name already exists!');
      return;
    }
    const finalName = newSeriesName.trim();
    setSeries([...series, { name: finalName, type: chartType, yAxisId: 'left' }]);
    setDataPoints(dataPoints.map((p) => ({ ...p, values: { ...p.values, [finalName]: '' } })));
  };

  const handleRemoveSeries = (sName) => {
    if (series.length <= 1) return;
    setSeries(series.filter((s) => s.name !== sName));
    setDataPoints(
      dataPoints.map((p) => {
        const next = { ...p.values };
        delete next[sName];
        return { ...p, values: next };
      })
    );
  };

  const handleAddPoint = () => {
    const pointName = window.prompt('Enter label (e.g. Q1, Dallas, 2026):', `Item ${dataPoints.length + 1}`);
    if (pointName === null) return;
    const initialValues = {};
    series.forEach((s) => {
      initialValues[s.name] = '';
    });
    setDataPoints([...dataPoints, { name: pointName.trim(), values: initialValues }]);
  };

  const handleJsonChange = (val) => {
    setJsonText(val);
    try {
      JSON.parse(val);
      setJsonError('');
    } catch (e) {
      setJsonError(e.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isTabular && jsonError) {
      alert('Please fix the JSON syntax error before inserting.');
      return;
    }
    if (isTabular && currentChartData.data.length === 0) {
      alert('Please enter at least one valid data point');
      return;
    }
    onInsert(currentChartData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-[#161331] border border-white/10 rounded-3xl w-full max-w-6xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-white/10 bg-[#1B173D]/50">
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles size={18} className="text-bloom-primary" />
              <span>{editingData ? 'Edit Interactive Visual' : 'Insert Chart or Interactive Visual'}</span>
            </h3>
            <p className="text-xs text-gray-400">
              34 chart types including statistical, hierarchical, maps, timelines, dashboards &amp; calculators.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-2">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Side: Type Picker + Data Editor */}
          <div className="lg:col-span-6 space-y-5">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                Visual Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Q4 Revenue & Growth Breakdown"
                className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-bloom-primary outline-none"
              />
            </div>

            {/* Category Tabs + Search */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Select Visual Type
                </label>
                <div className="relative w-44">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={typeSearch}
                    onChange={(e) => setTypeSearch(e.target.value)}
                    placeholder="Filter types..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-white focus:border-bloom-primary outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CHART_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      category === cat.id
                        ? 'bg-bloom-primary text-white'
                        : 'bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-2 rounded-xl bg-black/25 border border-white/10">
                {filteredTypes.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectType(t.id)}
                    className={`px-2.5 py-2 rounded-lg text-left text-[11px] font-semibold transition-all border ${
                      chartType === t.id
                        ? 'bg-bloom-primary text-white border-bloom-primary shadow'
                        : 'bg-white/5 text-gray-300 border-white/5 hover:border-white/20'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor Mode: Tabular vs JSON Config */}
            {isTabular ? (
              <div className="space-y-4">
                {/* Series Chips */}
                <div className="bg-white/5 p-3.5 rounded-2xl border border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                      <Table2 size={14} className="text-bloom-primary" /> Data Series
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-[11px] text-gray-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isStacked}
                          onChange={(e) => setIsStacked(e.target.checked)}
                          className="accent-bloom-primary"
                        />
                        Stacked
                      </label>
                      <button
                        type="button"
                        onClick={handleAddSeries}
                        className="text-xs text-bloom-primary font-bold flex items-center gap-1"
                      >
                        <Plus size={13} /> Add Series
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {series.map((s) => (
                      <div
                        key={s.name}
                        className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/10 text-xs text-white"
                      >
                        <span>{s.name}</span>
                        {series.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSeries(s.name)}
                            className="text-red-400 hover:text-red-300"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Data Points */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                      Data Points
                    </span>
                    <button
                      type="button"
                      onClick={handleAddPoint}
                      className="text-xs text-bloom-primary font-bold flex items-center gap-1"
                    >
                      <Plus size={13} /> Add Row
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {dataPoints.map((point, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-white/5 rounded-xl border border-white/5 flex flex-wrap gap-2 items-center"
                      >
                        <input
                          type="text"
                          value={point.name}
                          onChange={(e) =>
                            setDataPoints((curr) =>
                              curr.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p))
                            )
                          }
                          placeholder="Label"
                          className="flex-1 min-w-[110px] px-2.5 py-1.5 bg-white/10 border border-white/10 rounded-lg text-white text-xs outline-none focus:border-bloom-primary"
                        />
                        {series.map((s) => (
                          <input
                            key={s.name}
                            type="number"
                            value={point.values[s.name] ?? ''}
                            onChange={(e) =>
                              setDataPoints((curr) =>
                                curr.map((p, i) =>
                                  i === idx
                                    ? { ...p, values: { ...p.values, [s.name]: e.target.value } }
                                    : p
                                )
                              )
                            }
                            placeholder={s.name}
                            className="w-24 px-2.5 py-1.5 bg-white/10 border border-white/10 rounded-lg text-white text-xs outline-none focus:border-bloom-primary"
                          />
                        ))}
                        {dataPoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setDataPoints(dataPoints.filter((_, i) => i !== idx))}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                    <Code2 size={14} className="text-bloom-primary" />
                    Interactive Data Config (JSON)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectType(chartType)}
                    className="text-xs text-bloom-primary font-bold hover:underline"
                  >
                    Reset Sample Template
                  </button>
                </div>
                <textarea
                  rows={12}
                  value={jsonText}
                  onChange={(e) => handleJsonChange(e.target.value)}
                  className="w-full p-3 rounded-xl bg-black/40 border border-white/10 font-mono text-xs text-indigo-100 focus:border-bloom-primary outline-none"
                />
                {jsonError && (
                  <p className="text-xs text-rose-400 font-medium">JSON Error: {jsonError}</p>
                )}
              </div>
            )}
          </div>

          {/* Right Side: Live Preview */}
          <div className="lg:col-span-6 flex flex-col justify-start">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 h-full flex flex-col">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">
                <Eye size={14} className="text-bloom-primary" />
                <span>Live Interactive Preview ({typeMeta.label})</span>
              </div>

              <div className="flex-1 flex items-center justify-center">
                <div className="w-full">
                  <ChartCard chartData={currentChartData} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/10 bg-[#1B173D]/50 flex gap-4 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl border border-white/10 text-gray-300 font-semibold hover:bg-white/5 transition-all text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-8 py-2.5 rounded-xl bg-bloom-primary text-white font-bold hover:shadow-lg hover:shadow-bloom-primary/30 transition-all text-sm"
          >
            {editingData ? 'Update Visual' : 'Insert into Blog'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChartModal;
