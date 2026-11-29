import { useMemo } from 'react';
import EChartBox from './EChartBox';
import {
  BarChartRace,
  MotionBubbleChart,
  FlowchartVisual,
  DecisionTreeVisual,
  InteractiveMindMap,
  InteractiveTimeline,
  WordCloudVisual,
  ChoroplethDrilldownMap,
  FilterableDashboard,
  SliderCalculator,
} from './InteractiveVisuals';

const COLORS = ['#5D5CDE', '#005DE4', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'];

export const ADVANCED_CHART_TYPES = new Set([
  'horizontal-bar',
  'stacked-bar',
  'donut',
  'radar',
  'scatter',
  'bubble',
  'histogram',
  'boxplot',
  'funnel',
  'heatmap',
  'waterfall',
  'bullet',
  'gauge',
  'gantt',
  'sankey',
  'treemap',
  'sunburst',
  'flowchart',
  'decision-tree',
  'choropleth',
  'drilldown-map',
  'wordcloud',
  'mindmap',
  'collapsible-tree',
  'network',
  'bar-race',
  'motion-bubble',
  'timeline',
  'dashboard',
  'calculator',
]);

const AdvancedChartCard = ({ chartData }) => {
  const { type, data = [] } = chartData;
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#1E1B4B' : '#0f172a',
    borderColor: 'rgba(255,255,255,0.15)',
    textStyle: { color: '#fff', fontSize: 12 },
  };

  // Custom React interactive visuals
  if (type === 'bar-race') return <BarChartRace chartData={chartData} />;
  if (type === 'motion-bubble') return <MotionBubbleChart chartData={chartData} isDark={isDark} />;
  if (type === 'flowchart') return <FlowchartVisual chartData={chartData} />;
  if (type === 'decision-tree') return <DecisionTreeVisual chartData={chartData} />;
  if (type === 'mindmap' || type === 'collapsible-tree') return <InteractiveMindMap chartData={chartData} />;
  if (type === 'timeline') return <InteractiveTimeline chartData={chartData} />;
  if (type === 'wordcloud') return <WordCloudVisual chartData={chartData} />;
  if (type === 'choropleth' || type === 'drilldown-map') return <ChoroplethDrilldownMap chartData={chartData} />;
  if (type === 'dashboard') return <FilterableDashboard chartData={chartData} isDark={isDark} />;
  if (type === 'calculator') return <SliderCalculator chartData={chartData} />;

  // ECharts option builder
  const option = useMemo(() => {
    const keys = Array.isArray(data) && data[0] ? Object.keys(data[0]).filter((k) => k !== 'name' && k !== 'isTotal') : ['Value'];

    switch (type) {
      case 'horizontal-bar':
        return {
          tooltip: { trigger: 'axis', ...tooltipStyle },
          grid: { top: 16, right: 24, bottom: 24, left: 110 },
          xAxis: { type: 'value', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          yAxis: { type: 'category', data: data.map((d) => d.name), axisLabel: { color: textColor } },
          series: keys.map((k, idx) => ({
            name: k,
            type: 'bar',
            data: data.map((d) => d[k]),
            itemStyle: { color: COLORS[idx % COLORS.length], borderRadius: [0, 6, 6, 0] },
          })),
        };

      case 'stacked-bar':
        return {
          tooltip: { trigger: 'axis', ...tooltipStyle },
          legend: { top: 0, textStyle: { color: textColor } },
          grid: { top: 36, right: 20, bottom: 28, left: 44 },
          xAxis: { type: 'category', data: data.map((d) => d.name), axisLabel: { color: textColor } },
          yAxis: { type: 'value', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          series: keys.map((k, idx) => ({
            name: k,
            type: 'bar',
            stack: 'total',
            data: data.map((d) => d[k]),
            itemStyle: { color: COLORS[idx % COLORS.length] },
          })),
        };

      case 'donut':
        return {
          tooltip: { trigger: 'item', ...tooltipStyle },
          legend: { bottom: 0, textStyle: { color: textColor } },
          series: [
            {
              type: 'pie',
              radius: ['48%', '74%'],
              center: ['50%', '45%'],
              itemStyle: { borderRadius: 6, borderColor: isDark ? '#0D0B21' : '#fff', borderWidth: 2 },
              label: { color: textColor },
              data: data.map((d, idx) => ({
                name: d.name,
                value: d[keys[0]],
                itemStyle: { color: COLORS[idx % COLORS.length] },
              })),
            },
          ],
        };

      case 'radar':
        return {
          tooltip: { ...tooltipStyle },
          legend: { top: 0, textStyle: { color: textColor } },
          radar: {
            indicator: data.map((d) => ({ name: d.name, max: 100 })),
            axisName: { color: textColor },
            splitArea: { areaStyle: { color: isDark ? ['rgba(255,255,255,0.02)', 'rgba(255,255,255,0.04)'] : ['rgba(0,0,0,0.02)', 'rgba(0,0,0,0.04)'] } },
          },
          series: [
            {
              type: 'radar',
              data: keys.map((k, idx) => ({
                name: k,
                value: data.map((d) => d[k]),
                itemStyle: { color: COLORS[idx % COLORS.length] },
                areaStyle: { opacity: 0.2 },
              })),
            },
          ],
        };

      case 'scatter':
      case 'bubble':
        return {
          tooltip: {
            trigger: 'item',
            ...tooltipStyle,
            formatter: (p) => `<b>${p.data.name || ''}</b><br/>X: ${p.data.value[0]} · Y: ${p.data.value[1]}${type === 'bubble' ? ` · Size: ${p.data.value[2]}` : ''}`,
          },
          grid: { top: 24, right: 24, bottom: 36, left: 48 },
          xAxis: { type: 'value', name: chartData.xAxisLabel || '', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          yAxis: { type: 'value', name: chartData.yAxisLabel || '', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          series: [
            {
              type: 'scatter',
              symbolSize: (val) => (type === 'bubble' ? Math.max(18, Math.min(64, Number(val[2]) || 24)) : 14),
              data: data.map((d, idx) => ({
                name: d.name,
                value: [d.x, d.y, d.size || 20],
                itemStyle: { color: COLORS[idx % COLORS.length], opacity: 0.85 },
              })),
            },
          ],
        };

      case 'histogram':
        return {
          tooltip: { trigger: 'axis', ...tooltipStyle },
          grid: { top: 20, right: 20, bottom: 32, left: 44 },
          xAxis: { type: 'category', data: data.map((d) => d.name), axisLabel: { color: textColor } },
          yAxis: { type: 'value', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          series: [
            {
              type: 'bar',
              barCategoryGap: '2%',
              data: data.map((d) => d[keys[0]]),
              itemStyle: { color: '#5D5CDE', borderRadius: [4, 4, 0, 0] },
            },
          ],
        };

      case 'boxplot':
        return {
          tooltip: { trigger: 'item', ...tooltipStyle },
          grid: { top: 24, right: 20, bottom: 32, left: 44 },
          xAxis: { type: 'category', data: data.map((d) => d.name), axisLabel: { color: textColor } },
          yAxis: { type: 'value', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          series: [
            {
              type: 'boxplot',
              data: data.map((d) => [d.min, d.q1, d.median, d.q3, d.max]),
              itemStyle: { color: 'rgba(93,92,222,0.25)', borderColor: '#5D5CDE', borderWidth: 2 },
            },
          ],
        };

      case 'funnel':
        return {
          tooltip: { trigger: 'item', ...tooltipStyle },
          series: [
            {
              type: 'funnel',
              left: '12%',
              width: '76%',
              sort: 'descending',
              label: { color: '#fff', fontWeight: 'bold' },
              data: data.map((d, idx) => ({
                name: d.name,
                value: d[keys[0]],
                itemStyle: { color: COLORS[idx % COLORS.length] },
              })),
            },
          ],
        };

      case 'heatmap':
        return {
          tooltip: { position: 'top', ...tooltipStyle },
          grid: { top: 16, right: 20, bottom: 36, left: 100 },
          xAxis: { type: 'category', data: chartData.xLabels || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], axisLabel: { color: textColor } },
          yAxis: { type: 'category', data: chartData.yLabels || ['Row 1', 'Row 2'], axisLabel: { color: textColor } },
          visualMap: { min: 50, max: 100, show: false, inRange: { color: ['#312e81', '#5D5CDE', '#10B981'] } },
          series: [
            {
              type: 'heatmap',
              data: data.map((d) => [d.x, d.y, d.value]),
              label: { show: true, color: '#fff', fontSize: 11 },
            },
          ],
        };

      case 'waterfall': {
        let running = 0;
        const base = [];
        const vals = [];
        data.forEach((d) => {
          const val = Number(d[keys[0]] || 0);
          if (d.isTotal) {
            base.push(0);
            vals.push({ value: val, itemStyle: { color: '#5D5CDE' } });
          } else if (val >= 0) {
            base.push(running);
            vals.push({ value: val, itemStyle: { color: '#10B981' } });
            running += val;
          } else {
            running += val;
            base.push(running);
            vals.push({ value: Math.abs(val), itemStyle: { color: '#F43F5E' } });
          }
        });
        return {
          tooltip: { trigger: 'axis', ...tooltipStyle },
          grid: { top: 20, right: 20, bottom: 32, left: 48 },
          xAxis: { type: 'category', data: data.map((d) => d.name), axisLabel: { color: textColor } },
          yAxis: { type: 'value', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          series: [
            { type: 'bar', stack: 'wf', itemStyle: { color: 'transparent' }, emphasis: { itemStyle: { color: 'transparent' } }, data: base },
            { type: 'bar', stack: 'wf', data: vals, label: { show: true, position: 'top', color: textColor } },
          ],
        };
      }

      case 'bullet':
        return {
          tooltip: { trigger: 'axis', ...tooltipStyle },
          legend: { top: 0, textStyle: { color: textColor } },
          grid: { top: 36, right: 24, bottom: 24, left: 110 },
          xAxis: { type: 'value', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          yAxis: { type: 'category', data: data.map((d) => d.name), axisLabel: { color: textColor } },
          series: [
            { name: 'Max Capacity', type: 'bar', barGap: '-100%', data: data.map((d) => d.max), itemStyle: { color: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' } },
            { name: 'Actual', type: 'bar', barWidth: 16, data: data.map((d) => d.actual), itemStyle: { color: '#5D5CDE', borderRadius: [0, 4, 4, 0] } },
            { name: 'Target', type: 'scatter', symbol: 'rect', symbolSize: [4, 24], data: data.map((d) => d.target), itemStyle: { color: '#F59E0B' } },
          ],
        };

      case 'gauge': {
        const pt = data[0] || { name: 'Score', value: 85 };
        return {
          tooltip: { ...tooltipStyle },
          series: [
            {
              type: 'gauge',
              min: chartData.min ?? 0,
              max: chartData.max ?? 100,
              progress: { show: true, width: 16, itemStyle: { color: '#5D5CDE' } },
              axisLine: { lineStyle: { width: 16, color: [[1, isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)']] } },
              axisTick: { show: false },
              splitLine: { length: 10, lineStyle: { color: textColor } },
              axisLabel: { color: textColor, distance: 20 },
              detail: { valueAnimation: true, formatter: `{value}${chartData.unit || '%'}`, color: isDark ? '#fff' : '#0f172a', fontSize: 24, fontWeight: 'bold' },
              title: { color: textColor, fontSize: 13 },
              data: [{ value: pt.value, name: pt.name }],
            },
          ],
        };
      }

      case 'gantt':
        return {
          tooltip: { trigger: 'axis', ...tooltipStyle },
          grid: { top: 20, right: 24, bottom: 28, left: 130 },
          xAxis: { type: 'value', name: 'Days', splitLine: { lineStyle: { color: gridColor } }, axisLabel: { color: textColor } },
          yAxis: { type: 'category', data: data.map((d) => d.name), inverse: true, axisLabel: { color: textColor } },
          series: [
            { type: 'bar', stack: 'gantt', itemStyle: { color: 'transparent' }, data: data.map((d) => d.start) },
            {
              type: 'bar',
              stack: 'gantt',
              data: data.map((d, idx) => ({
                value: Math.max(1, (d.end || 10) - (d.start || 0)),
                itemStyle: { color: COLORS[idx % COLORS.length], borderRadius: 6 },
              })),
              label: { show: true, position: 'inside', formatter: (p) => data[p.dataIndex]?.owner || '', color: '#fff', fontSize: 11 },
            },
          ],
        };

      case 'sankey':
        return {
          tooltip: { trigger: 'item', ...tooltipStyle },
          series: [
            {
              type: 'sankey',
              emphasis: { focus: 'adjacency' },
              nodeAlign: 'justify',
              label: { color: textColor, fontWeight: 'bold' },
              lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.45 },
              data: (chartData.nodes || []).map((n, idx) => ({ ...n, itemStyle: { color: COLORS[idx % COLORS.length] } })),
              links: data,
            },
          ],
        };

      case 'treemap':
        return {
          tooltip: { ...tooltipStyle },
          color: COLORS,
          series: [
            {
              type: 'treemap',
              roam: false,
              nodeClick: 'zoomToNode',
              breadcrumb: { show: true, itemStyle: { color: '#5D5CDE', textStyle: { color: '#fff' } } },
              label: { show: true, formatter: '{b}\n${c}M', fontWeight: 'bold' },
              data,
            },
          ],
        };

      case 'sunburst':
        return {
          tooltip: { ...tooltipStyle },
          color: COLORS,
          series: [
            {
              type: 'sunburst',
              radius: ['15%', '90%'],
              nodeClick: 'rootToNode',
              label: { rotate: 'radial', color: '#fff', fontSize: 11 },
              data,
            },
          ],
        };

      case 'network':
        return {
          tooltip: { ...tooltipStyle },
          color: COLORS,
          series: [
            {
              type: 'graph',
              layout: 'force',
              roam: true,
              draggable: true,
              force: { repulsion: 240, edgeLength: 90 },
              label: { show: true, position: 'bottom', color: textColor, fontWeight: 'bold' },
              categories: [{ name: 'Core' }, { name: 'CRE' }, { name: 'Tech' }],
              data: data.map((n) => ({ ...n, symbolSize: n.value || 28 })),
              links: chartData.links || [],
              lineStyle: { color: '#5D5CDE', opacity: 0.5, width: 2 },
            },
          ],
        };

      default:
        return null;
    }
  }, [type, data, chartData, isDark, textColor, gridColor]);

  if (!option) return null;
  return <EChartBox option={option} height={350} />;
};

export default AdvancedChartCard;
