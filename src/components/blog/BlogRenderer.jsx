import { useState } from 'react';
import parse, { domToReact } from 'html-react-parser';
import DOMPurify from 'dompurify';
import AdvancedChartCard, { ADVANCED_CHART_TYPES } from './AdvancedChartCard';
import { generateSlug } from '../../utils/slug';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell,
    AreaChart, Area, ComposedChart, LabelList
} from 'recharts';
import React, { Component } from 'react';
import Reveal from '../common/Reveal';
import { ResponsiveImageBlock, AnimatedGifBlock, VideoPlayerBlock } from './MediaBlocks';

class ChartErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Chart Rendering Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="my-12 p-8 bg-red-500/10 border border-red-500/20 rounded-3xl text-center">
                    <h4 className="text-red-400 font-bold mb-2">Error Displaying Chart</h4>
                    <p className="text-sm text-gray-400">There was an issue rendering this interactive chart data.</p>
                </div>
            );
        }
        return this.props.children;
    }
}

const formatTableCellValue = (val, title = '', key = '') => {
    if (val === null || val === undefined || val === '') return '—';
    if (typeof val === 'object') return JSON.stringify(val);

    const num = typeof val === 'number' ? val : (typeof val === 'string' && /^-?\d+(\.\d+)?$/.test(val.trim()) ? Number(val.trim()) : NaN);
    if (!Number.isNaN(num)) {
        const formatted = num.toLocaleString('en-US', { maximumFractionDigits: 2 });
        const context = `${title} ${key}`;
        const isPercent = /%|percent|share|rate|ratio|margin/i.test(key);
        const isUsd = /(?:\bUSD\b|\$)/i.test(context);
        if (isUsd && !isPercent) {
            return num < 0 ? `-$${Math.abs(num).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : `$${formatted}`;
        }
        return formatted;
    }

    return String(val);
};

const formatAxisTick = (val, title = '') => {
    const num = Number(val);
    if (Number.isNaN(num)) return val;
    const isUsd = /(?:\bUSD\b|\$)/i.test(title);
    const abs = Math.abs(num);
    let formatted;
    if (abs >= 1_000_000) formatted = `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    else if (abs >= 10_000) formatted = `${(num / 1_000).toFixed(0)}k`;
    else formatted = num.toLocaleString('en-US', { maximumFractionDigits: 1 });
    return isUsd ? (num < 0 ? `-$${formatted.replace('-', '')}` : `$${formatted}`) : formatted;
};

const ChartCard = ({ chartData }) => {
    const [viewMode, setViewMode] = useState('chart');
    const { type, title, data, seriesConfig = {}, isStacked = false } = chartData;

    const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    // Vibrant High-Contrast Institutional Color Palette
    const COLORS = isDark
        ? ['#60A5FA', '#34D399', '#A78BFA', '#FBBF24', '#F472B6', '#38BDF8']
        : ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6'];
    const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.07)";
    const textColor = isDark ? "#CBD5E1" : "#475569";

    const isAdvancedType = ADVANCED_CHART_TYPES.has(type);
    const dataKeys = Array.isArray(data) && data.length > 0 ? Object.keys(data[0]).filter(key => key !== 'name') : ['value'];
    const isMultiSeries = dataKeys.length > 1;

    // Determine if we need a Composed chart (mixed types or specific config)
    const hasMixedTypes = Object.values(seriesConfig).some(c => c.type && c.type !== type);
    const hasSecondaryAxis = Object.values(seriesConfig).some(c => c.yAxisId === 'right');
    const isComposed = type === 'composed' || hasMixedTypes || hasSecondaryAxis;

    return (
        <div className="my-10 p-5 sm:p-8 bg-gradient-to-br from-white via-slate-50/90 to-indigo-50/40 dark:from-[#121631] dark:via-[#10142A] dark:to-[#0D1124] backdrop-blur-md rounded-3xl border border-slate-200/90 dark:border-white/10 shadow-xl shadow-slate-900/[0.04] dark:shadow-black/40 relative overflow-hidden group text-left">
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#102A4C] via-bloom-primary to-cyan-500" />
            <div className="absolute -top-10 -right-10 w-44 h-44 bg-bloom-primary/10 blur-[70px] rounded-full group-hover:bg-bloom-primary/15 transition-colors pointer-events-none" />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6 px-1 md:px-0 relative z-10">
                {title ? (
                    <div className="space-y-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-bloom-primary dark:text-cyan-400 block">
                            Interactive Data Brief
                        </span>
                        <div className="flex items-center gap-2.5">
                            <div className="w-1.5 h-6 bg-gradient-to-b from-[#102A4C] to-bloom-primary dark:from-cyan-400 dark:to-bloom-primary rounded-full" />
                            <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{title}</h3>
                        </div>
                    </div>
                ) : <div />}

                <div className="flex bg-slate-200/80 dark:bg-white/10 p-1 rounded-xl self-start border border-slate-300/60 dark:border-white/10">
                    <button
                        onClick={() => setViewMode('chart')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === 'chart' ? 'bg-gradient-to-r from-[#102A4C] to-bloom-primary text-white shadow-md' : 'text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        Visual
                    </button>
                    <button
                        onClick={() => setViewMode('table')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === 'table' ? 'bg-gradient-to-r from-[#102A4C] to-bloom-primary text-white shadow-md' : 'text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white'}`}
                    >
                        Data Table
                    </button>
                </div>
            </div>

            <div className={`${viewMode === 'chart' ? 'min-h-[360px]' : ''} w-full px-1 md:px-0 relative z-10`}>
                {viewMode === 'chart' ? (
                    isAdvancedType ? (
                        <AdvancedChartCard chartData={chartData} />
                    ) : (
                    <ResponsiveContainer width="100%" height={360}>
                        {isComposed ? (
                            <ComposedChart data={data} margin={{ top: 24, right: hasSecondaryAxis ? 16 : 24, left: 10, bottom: 16 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                <XAxis dataKey="name" stroke={textColor} fontSize={12} fontWeight={600} tickLine={false} axisLine={{ stroke: gridColor }} tick={{ dy: 10 }} />
                                <YAxis yAxisId="left" width={60} stroke={textColor} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => formatAxisTick(v, title)} />
                                {hasSecondaryAxis && <YAxis yAxisId="right" orientation="right" width={56} stroke={textColor} fontSize={12} tickLine={false} axisLine={false} />}
                                <Tooltip
                                    formatter={(value, name) => [formatTableCellValue(value, title, name), name]}
                                    contentStyle={{
                                        backgroundColor: '#1E1B4B',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                                        padding: '8px 12px'
                                    }}
                                    itemStyle={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '14px' }}
                                    labelStyle={{ color: '#93C5FD', marginBottom: '4px', fontWeight: 'bold' }}
                                />
                                <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px', fontSize: '12px', fontWeight: 'bold' }} />
                                
                                {dataKeys.map((key, index) => {
                                    const config = seriesConfig[key] || { type: type || 'bar' };
                                    const sType = config.type || type || 'bar';
                                    const yAxisId = config.yAxisId || 'left';
                                    const color = COLORS[index % COLORS.length];

                                    if (sType === 'bar') {
                                        return <Bar key={key} dataKey={key} name={key} yAxisId={yAxisId} fill={color} radius={[6, 6, 0, 0]} maxBarSize={68} stackId={isStacked ? 'a' : undefined} />;
                                    } else if (sType === 'area') {
                                        return (
                                            <Area 
                                                key={key} 
                                                type="monotone" 
                                                dataKey={key} 
                                                name={key} 
                                                yAxisId={yAxisId} 
                                                stroke={color} 
                                                fill={color} 
                                                fillOpacity={0.3} 
                                                stackId={isStacked ? 'a' : undefined} 
                                            />
                                        );
                                    } else {
                                        return <Line key={key} type="monotone" dataKey={key} name={key} yAxisId={yAxisId} stroke={color} strokeWidth={4} dot={{ r: 6, fill: color, strokeWidth: 2, stroke: '#fff' }} />;
                                    }
                                })}
                            </ComposedChart>
                        ) : type === 'bar' ? (
                            <BarChart data={data} barCategoryGap="24%" margin={{ top: 28, right: 24, left: 10, bottom: 16 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                <XAxis dataKey="name" stroke={textColor} fontSize={12} fontWeight={600} tickLine={false} axisLine={{ stroke: gridColor }} tick={{ dy: 10 }} />
                                <YAxis width={60} stroke={textColor} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => formatAxisTick(v, title)} />
                                <Tooltip
                                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)' }}
                                    formatter={(value, name) => [formatTableCellValue(value, title, name), name]}
                                    contentStyle={{
                                        backgroundColor: '#1E1B4B',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                                        padding: '8px 12px'
                                    }}
                                    itemStyle={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '14px' }}
                                    labelStyle={{ color: '#93C5FD', marginBottom: '4px', fontWeight: 'bold' }}
                                />
                                {isMultiSeries && <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px', fontSize: '12px', fontWeight: 'bold' }} />}
                                {dataKeys.map((key, index) => (
                                    <Bar 
                                        key={key} 
                                        dataKey={key} 
                                        name={key} 
                                        fill={COLORS[index % COLORS.length]} 
                                        radius={[8, 8, 0, 0]} 
                                        maxBarSize={isMultiSeries ? 56 : 84} 
                                        stackId={isStacked ? 'a' : undefined}
                                    >
                                        {!isMultiSeries && (
                                            <LabelList
                                                dataKey={key}
                                                position="top"
                                                formatter={(v) => formatTableCellValue(v, title, key)}
                                                style={{ fill: isDark ? '#E2E8F0' : '#1E293B', fontSize: 12, fontWeight: 700 }}
                                            />
                                        )}
                                        {!isMultiSeries && Array.isArray(data) && data.map((_, cIdx) => (
                                            <Cell key={`bar-cell-${cIdx}`} fill={COLORS[cIdx % COLORS.length]} />
                                        ))}
                                    </Bar>
                                ))}
                            </BarChart>
                        ) : type === 'line' ? (
                            <LineChart data={data} margin={{ top: 24, right: 24, left: 10, bottom: 16 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                <XAxis dataKey="name" stroke={textColor} fontSize={12} fontWeight={600} tickLine={false} axisLine={{ stroke: gridColor }} tick={{ dy: 10 }} />
                                <YAxis width={60} stroke={textColor} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => formatAxisTick(v, title)} />
                                <Tooltip
                                    formatter={(value, name) => [formatTableCellValue(value, title, name), name]}
                                    contentStyle={{
                                        backgroundColor: '#1E1B4B',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                                        padding: '8px 12px'
                                    }}
                                    itemStyle={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '14px' }}
                                    labelStyle={{ color: '#93C5FD', marginBottom: '4px', fontWeight: 'bold' }}
                                    cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }}
                                />
                                {isMultiSeries && <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px', fontSize: '12px', fontWeight: 'bold' }} />}
                                {dataKeys.map((key, index) => (
                                    <Line
                                        key={key}
                                        type="monotone"
                                        dataKey={key}
                                        name={key}
                                        stroke={COLORS[index % COLORS.length]}
                                        strokeWidth={4}
                                        dot={{ r: 6, fill: COLORS[index % COLORS.length], strokeWidth: 2, stroke: '#fff' }}
                                        activeDot={{ r: 8, strokeWidth: 0 }}
                                    />
                                ))}
                            </LineChart>
                        ) : type === 'pie' ? (
                            <PieChart>
                                <Pie
                                    data={data}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={75}
                                    outerRadius={115}
                                    paddingAngle={5}
                                    dataKey={dataKeys[0]}
                                    stroke="none"
                                >
                                    {data.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value, name) => [formatTableCellValue(value, title, name), name]}
                                    contentStyle={{
                                        backgroundColor: '#1E1B4B',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                                        padding: '8px 12px'
                                    }}
                                    itemStyle={{ color: '#ffffff', fontWeight: 'bold', fontSize: '14px' }}
                                />
                                <Legend verticalAlign="bottom" height={36} />
                            </PieChart>
                        ) : (
                            <AreaChart data={data} margin={{ top: 24, right: 24, left: 10, bottom: 16 }}>
                                <defs>
                                    {dataKeys.map((key, index) => (
                                        <linearGradient key={`grad-${key}`} id={`color-${key}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.3} />
                                            <stop offset="95%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0} />
                                        </linearGradient>
                                    ))}
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                                <XAxis dataKey="name" stroke={textColor} fontSize={12} fontWeight={600} tickLine={false} axisLine={{ stroke: gridColor }} tick={{ dy: 10 }} />
                                <YAxis width={60} stroke={textColor} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => formatAxisTick(v, title)} />
                                <Tooltip
                                    formatter={(value, name) => [formatTableCellValue(value, title, name), name]}
                                    contentStyle={{
                                        backgroundColor: '#1E1B4B',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.5)',
                                        padding: '8px 12px'
                                    }}
                                    itemStyle={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: '14px' }}
                                    labelStyle={{ color: '#93C5FD', marginBottom: '4px', fontWeight: 'bold' }}
                                />
                                {isMultiSeries && <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px', fontSize: '12px', fontWeight: 'bold' }} />}
                                {dataKeys.map((key, index) => (
                                    <Area 
                                        key={key}
                                        type="monotone" 
                                        dataKey={key} 
                                        name={key}
                                        stroke={COLORS[index % COLORS.length]} 
                                        strokeWidth={3} 
                                        fillOpacity={1} 
                                        fill={`url(#color-${key})`} 
                                        stackId={isStacked ? 'a' : undefined}
                                    />
                                ))}
                            </AreaChart>
                        )}
                    </ResponsiveContainer>
                    )
                ) : (
                    <div className="overflow-x-auto max-h-[420px] rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.02]">
                        {Array.isArray(data) ? (
                        <table className="w-full text-left text-sm border-collapse">
                            <thead>
                                <tr className="bg-slate-100/80 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-gray-400">
                                    <th className="px-4 sm:px-5 py-3.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap text-left">Category</th>
                                    {dataKeys.map(key => (
                                        <th key={key} className="px-4 sm:px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-center whitespace-nowrap">{key}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {data.map((item, i) => (
                                    <tr key={i} className="border-b last:border-b-0 border-slate-100 dark:border-white/5 hover:bg-slate-100/50 dark:hover:bg-white/[0.03] transition-colors">
                                        <td className="px-4 sm:px-5 py-3.5 text-slate-800 dark:text-white font-medium text-left">
                                            {typeof item.name === 'object' ? JSON.stringify(item.name) : item.name}
                                        </td>
                                        {dataKeys.map(key => (
                                            <td key={key} className="px-4 sm:px-5 py-3.5 text-bloom-primary dark:text-cyan-400 font-bold text-center tabular-nums whitespace-nowrap">
                                                {formatTableCellValue(item[key], title, key)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        ) : (
                            <pre className="p-4 text-xs font-mono text-slate-700 dark:text-gray-300 overflow-auto">
                                {JSON.stringify(data, null, 2)}
                            </pre>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const decodeEmbedPayload = (rawData) => {
    if (!rawData) return null;
    const cleaned = rawData.trim()
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s/g, '');

    const attempts = [
        () => JSON.parse(decodeURIComponent(escape(atob(cleaned)))),
        () => JSON.parse(atob(cleaned)),
        () => JSON.parse(cleaned),
        () => JSON.parse(decodeURIComponent(escape(atob(cleaned.replace(/-/g, '+').replace(/_/g, '/')))))
    ];

    for (const attempt of attempts) {
        try {
            return attempt();
        } catch {
            continue;
        }
    }
    return null;
};

const BlogRenderer = ({ content }) => {
    // Clean up empty paragraphs and consecutive breaks that cause huge gaps
    const sanitizedHtml = (content || '')
        .replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '')
        .replace(/(<br\s*\/?>\s*){2,}/gi, '<br/>');

    return (
        <div className="blog-content">
            {parse(DOMPurify.sanitize(sanitizedHtml, {
                ADD_ATTR: ['data-chart', 'data-media-image', 'data-media-gif', 'data-media-video', 'class', 'style', 'id'],
                ADD_TAGS: ['div', 'h1', 'h2', 'h3', 'h4', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr']
            }), {
                replace: (domNode) => {
                    // 0. Advanced Media Blocks (Image, Animated GIF, External Video)
                    if (domNode.attribs?.['data-media-image']) {
                        const data = decodeEmbedPayload(domNode.attribs['data-media-image']);
                        return data ? <ResponsiveImageBlock data={data} /> : <></>;
                    }
                    if (domNode.attribs?.['data-media-gif']) {
                        const data = decodeEmbedPayload(domNode.attribs['data-media-gif']);
                        return data ? <AnimatedGifBlock data={data} /> : <></>;
                    }
                    if (domNode.attribs?.['data-media-video']) {
                        const data = decodeEmbedPayload(domNode.attribs['data-media-video']);
                        return data ? <VideoPlayerBlock data={data} /> : <></>;
                    }

                    // Legacy <img> tags: ensure responsive + lazy loading
                    if (domNode.name === 'img' && domNode.attribs?.src) {
                        return (
                            <img
                                {...domNode.attribs}
                                loading={domNode.attribs.loading || 'lazy'}
                                className={`rounded-xl max-w-full h-auto my-6 mx-auto block ${domNode.attribs.class || ''}`}
                            />
                        );
                    }
                    // 1. Chart replacement
                    const hasChartData = domNode.attribs && domNode.attribs['data-chart'];
                    const isPlaceholder = domNode.attribs && domNode.attribs.class && domNode.attribs.class.includes('custom-chart-placeholder');

                    if (hasChartData || isPlaceholder) {
                        try {
                            let chartData;
                            let rawData = domNode.attribs['data-chart'];

                            if (!rawData) {
                                console.warn("Chart element found but no data-chart attribute present");
                                return null;
                            }

                            rawData = rawData.trim()
                                .replace(/&quot;/g, '"')
                                .replace(/&amp;/g, '&')
                                .replace(/&lt;/g, '<')
                                .replace(/&gt;/g, '>')
                                .replace(/\s/g, '');

                            const tryDecode = (str) => {
                                const attempts = [
                                    () => JSON.parse(decodeURIComponent(escape(atob(str)))),
                                    () => JSON.parse(atob(str)),
                                    () => JSON.parse(str),
                                    () => JSON.parse(decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/')))))
                                ];

                                for (let attempt of attempts) {
                                    try {
                                        return attempt();
                                    } catch (e) {
                                        continue;
                                    }
                                }
                                throw new Error("All decoding attempts failed");
                            };

                            try {
                                chartData = tryDecode(rawData);
                            } catch (error) {
                                console.error("Chart data parsing failed:", error);
                                return <></>;
                            }

                            if (!chartData || !chartData.data) {
                                console.warn("Invalid chart data structure:", chartData);
                                return <></>;
                            }

                            return (
                                <ChartErrorBoundary>
                                    <ChartCard chartData={chartData} />
                                </ChartErrorBoundary>
                            );
                        } catch (e) {
                            console.error("General chart error:", e);
                            return null;
                        }
                    }

                    // 2. Heading anchor ID injection for TOC navigation
                    if (domNode.name === 'h2' || domNode.name === 'h3') {
                        const text = domNode.children ? domNode.children.map(c => c.data || '').join('') : '';
                        const id = generateSlug(text) || `section-${Math.random().toString(36).substr(2, 6)}`;
                        const Tag = domNode.name;
                        const tagClass = domNode.name === 'h2'
                            ? 'text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-8 mb-3 tracking-tight scroll-mt-24 flex items-center gap-2'
                            : 'text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-6 mb-2 tracking-tight scroll-mt-24 flex items-center gap-2';
                        return (
                            <Tag id={id} className={tagClass}>
                                {domToReact(domNode.children)}
                            </Tag>
                        );
                    }

                    // 3. Paragraph handling (empty collapse + figure callouts)
                    if (domNode.name === 'p') {
                        const getDeepText = (node) => {
                            if (!node) return '';
                            if (node.data) return node.data;
                            if (node.children) return node.children.map(getDeepText).join('');
                            return '';
                        };
                        const text = getDeepText(domNode).replace(/\u00a0/g, ' ').trim();

                        // Collapse empty paragraphs (prevents 200px+ gaps)
                        if (!text) {
                            return <></>;
                        }

                        if (text.startsWith('Figure') || text.startsWith('Fig.')) {
                            return (
                                <div className="my-4 p-3 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 text-center flex items-center justify-center gap-2">
                                    <span className="text-bloom-primary">📊</span>
                                    <span>{domToReact(domNode.children)}</span>
                                </div>
                            );
                        }
                    }

                    // 4. Subtle dividers
                    if (domNode.name === 'hr') {
                        return <hr className="my-4 border-slate-200/70 dark:border-white/10" />;
                    }
                }
            })}
        </div>
    );
};

export default BlogRenderer;
export { ChartCard };
