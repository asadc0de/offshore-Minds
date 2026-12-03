export const CHART_CATEGORIES = [
  { id: 'all', label: 'All (34)' },
  { id: 'standard', label: 'Standard' },
  { id: 'statistical', label: 'Statistical' },
  { id: 'hierarchy', label: 'Hierarchy & Flow' },
  { id: 'geo', label: 'Geo & Text' },
  { id: 'interactive', label: 'Dynamic & Interactive' },
];

export const CHART_TYPES = [
  // Standard
  { id: 'bar', label: 'Column Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'horizontal-bar', label: 'Bar Chart (Horizontal)', category: 'standard', editorMode: 'tabular' },
  { id: 'stacked-bar', label: 'Stacked Bar Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'line', label: 'Line Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'area', label: 'Area Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'pie', label: 'Pie Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'donut', label: 'Donut Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'radar', label: 'Radar Chart', category: 'standard', editorMode: 'tabular' },
  { id: 'composed', label: 'Combo (Bar + Line)', category: 'standard', editorMode: 'tabular' },

  // Statistical
  { id: 'scatter', label: 'Scatter Plot', category: 'statistical', editorMode: 'json' },
  { id: 'bubble', label: 'Bubble Chart', category: 'statistical', editorMode: 'json' },
  { id: 'histogram', label: 'Histogram', category: 'statistical', editorMode: 'tabular' },
  { id: 'boxplot', label: 'Box Plot', category: 'statistical', editorMode: 'json' },
  { id: 'funnel', label: 'Funnel Chart', category: 'statistical', editorMode: 'tabular' },
  { id: 'heatmap', label: 'Heatmap', category: 'statistical', editorMode: 'json' },
  { id: 'waterfall', label: 'Waterfall Chart', category: 'statistical', editorMode: 'tabular' },
  { id: 'bullet', label: 'Bullet Graph', category: 'statistical', editorMode: 'json' },
  { id: 'gauge', label: 'Gauge Chart', category: 'statistical', editorMode: 'json' },

  // Hierarchy & Flow
  { id: 'gantt', label: 'Gantt Chart', category: 'hierarchy', editorMode: 'json' },
  { id: 'sankey', label: 'Sankey Diagram', category: 'hierarchy', editorMode: 'json' },
  { id: 'treemap', label: 'Zoomable Treemap', category: 'hierarchy', editorMode: 'json' },
  { id: 'sunburst', label: 'Zoomable Sunburst', category: 'hierarchy', editorMode: 'json' },
  { id: 'flowchart', label: 'Flowchart', category: 'hierarchy', editorMode: 'json' },
  { id: 'decision-tree', label: 'Decision Tree', category: 'hierarchy', editorMode: 'json' },

  // Geo & Text
  { id: 'choropleth', label: 'Choropleth Map', category: 'geo', editorMode: 'json' },
  { id: 'drilldown-map', label: 'Drill-Down Map', category: 'geo', editorMode: 'json' },
  { id: 'wordcloud', label: 'Word Cloud', category: 'geo', editorMode: 'json' },

  // Dynamic & Interactive
  { id: 'mindmap', label: 'Interactive Mind Map', category: 'interactive', editorMode: 'json' },
  { id: 'collapsible-tree', label: 'Collapsible Tree', category: 'interactive', editorMode: 'json' },
  { id: 'network', label: 'Network (Force) Graph', category: 'interactive', editorMode: 'json' },
  { id: 'bar-race', label: 'Animated Bar Race', category: 'interactive', editorMode: 'json' },
  { id: 'motion-bubble', label: 'Motion Bubble Chart', category: 'interactive', editorMode: 'json' },
  { id: 'timeline', label: 'Interactive Timeline', category: 'interactive', editorMode: 'json' },
  { id: 'dashboard', label: 'Filterable Dashboard', category: 'interactive', editorMode: 'json' },
  { id: 'calculator', label: 'Slider Calculator', category: 'interactive', editorMode: 'json' },
];

export const getChartTypeMeta = (type) =>
  CHART_TYPES.find((t) => t.id === type) || CHART_TYPES[0];

export const getChartTemplate = (type) => {
  switch (type) {
    case 'horizontal-bar':
      return {
        type: 'horizontal-bar',
        title: 'Top CRE Markets by Net Absorption (M sq ft)',
        data: [
          { name: 'Dallas-Fort Worth', Value: 28.4 },
          { name: 'Phoenix', Value: 21.7 },
          { name: 'Atlanta', Value: 18.9 },
          { name: 'Austin', Value: 15.2 },
          { name: 'Nashville', Value: 12.6 },
        ],
      };

    case 'stacked-bar':
      return {
        type: 'stacked-bar',
        title: 'Quarterly Revenue Mix ($M)',
        isStacked: true,
        data: [
          { name: 'Q1', Advisory: 42, Modeling: 31, Analytics: 24 },
          { name: 'Q2', Advisory: 48, Modeling: 36, Analytics: 29 },
          { name: 'Q3', Advisory: 55, Modeling: 42, Analytics: 35 },
          { name: 'Q4', Advisory: 63, Modeling: 49, Analytics: 44 },
        ],
      };

    case 'donut':
      return {
        type: 'donut',
        title: 'Portfolio Allocation by Asset Class',
        data: [
          { name: 'Multifamily', Value: 38 },
          { name: 'Industrial', Value: 29 },
          { name: 'Retail', Value: 14 },
          { name: 'Office', Value: 11 },
          { name: 'Data Centers', Value: 8 },
        ],
      };

    case 'radar':
      return {
        type: 'radar',
        title: 'Market Readiness Scorecard',
        data: [
          { name: 'Yield', Target: 88, Benchmark: 72 },
          { name: 'Liquidity', Target: 82, Benchmark: 75 },
          { name: 'Occupancy', Target: 94, Benchmark: 84 },
          { name: 'Rent Growth', Target: 79, Benchmark: 68 },
          { name: 'ESG Score', Target: 85, Benchmark: 65 },
        ],
      };

    case 'scatter':
      return {
        type: 'scatter',
        title: 'Cap Rate (%) vs. Occupancy (%) Across Assets',
        xAxisLabel: 'Occupancy (%)',
        yAxisLabel: 'Cap Rate (%)',
        data: [
          { name: 'Asset A', x: 96, y: 5.1 },
          { name: 'Asset B', x: 92, y: 5.6 },
          { name: 'Asset C', x: 88, y: 6.4 },
          { name: 'Asset D', x: 94, y: 5.3 },
          { name: 'Asset E', x: 84, y: 7.1 },
          { name: 'Asset F', x: 97, y: 4.9 },
          { name: 'Asset G', x: 90, y: 6.0 },
        ],
      };

    case 'bubble':
      return {
        type: 'bubble',
        title: 'Deal Size ($M) vs. IRR (%) & Hold Period',
        xAxisLabel: 'Hold Period (Yrs)',
        yAxisLabel: 'Target IRR (%)',
        data: [
          { name: 'Sunbelt Multifamily', x: 5, y: 16.4, size: 48 },
          { name: 'Midwest Logistics', x: 7, y: 14.2, size: 65 },
          { name: 'Austin Mixed-Use', x: 4, y: 18.8, size: 35 },
          { name: 'Phoenix Cold Storage', x: 6, y: 17.1, size: 54 },
          { name: 'Charlotte Retail', x: 8, y: 12.6, size: 28 },
        ],
      };

    case 'histogram':
      return {
        type: 'histogram',
        title: 'Distribution of Deal IRR (%) Across 120 Underwritten Deals',
        data: [
          { name: '8–10%', Deals: 8 },
          { name: '10–12%', Deals: 19 },
          { name: '12–14%', Deals: 34 },
          { name: '14–16%', Deals: 31 },
          { name: '16–18%', Deals: 18 },
          { name: '18–20%', Deals: 10 },
        ],
      };

    case 'boxplot':
      return {
        type: 'boxplot',
        title: 'Cap Rate Spread by Region (Min / Q1 / Median / Q3 / Max %)',
        data: [
          { name: 'Northeast', min: 4.5, q1: 5.1, median: 5.5, q3: 6.0, max: 6.8 },
          { name: 'Sunbelt', min: 4.2, q1: 4.7, median: 5.2, q3: 5.6, max: 6.2 },
          { name: 'Midwest', min: 5.4, q1: 6.0, median: 6.5, q3: 7.1, max: 7.9 },
          { name: 'West Coast', min: 3.9, q1: 4.4, median: 4.9, q3: 5.4, max: 6.1 },
        ],
      };

    case 'funnel':
      return {
        type: 'funnel',
        title: 'Deal Pipeline Conversion Funnel',
        data: [
          { name: 'Deals Screened', Value: 420 },
          { name: 'Initial Underwriting', Value: 185 },
          { name: 'LOI Submitted', Value: 64 },
          { name: 'Due Diligence', Value: 28 },
          { name: 'Closed Deals', Value: 14 },
        ],
      };

    case 'heatmap':
      return {
        type: 'heatmap',
        title: 'Team Capacity Utilization (%) by Day & Pod',
        xLabels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        yLabels: ['Modeling Pod', 'FP&A Pod', 'Analytics Pod', 'Web Studio'],
        data: [
          { name: 'Modeling Pod · Mon', x: 0, y: 0, value: 82 },
          { name: 'Modeling Pod · Tue', x: 1, y: 0, value: 94 },
          { name: 'Modeling Pod · Wed', x: 2, y: 0, value: 91 },
          { name: 'Modeling Pod · Thu', x: 3, y: 0, value: 88 },
          { name: 'Modeling Pod · Fri', x: 4, y: 0, value: 74 },
          { name: 'FP&A Pod · Mon', x: 0, y: 1, value: 76 },
          { name: 'FP&A Pod · Tue', x: 1, y: 1, value: 85 },
          { name: 'FP&A Pod · Wed', x: 2, y: 1, value: 90 },
          { name: 'FP&A Pod · Thu', x: 3, y: 1, value: 92 },
          { name: 'FP&A Pod · Fri', x: 4, y: 1, value: 68 },
          { name: 'Analytics Pod · Mon', x: 0, y: 2, value: 70 },
          { name: 'Analytics Pod · Tue', x: 1, y: 2, value: 78 },
          { name: 'Analytics Pod · Wed', x: 2, y: 2, value: 86 },
          { name: 'Analytics Pod · Thu', x: 3, y: 2, value: 84 },
          { name: 'Analytics Pod · Fri', x: 4, y: 2, value: 72 },
          { name: 'Web Studio · Mon', x: 0, y: 3, value: 88 },
          { name: 'Web Studio · Tue', x: 1, y: 3, value: 95 },
          { name: 'Web Studio · Wed', x: 2, y: 3, value: 92 },
          { name: 'Web Studio · Thu', x: 3, y: 3, value: 89 },
          { name: 'Web Studio · Fri', x: 4, y: 3, value: 80 },
        ],
      };

    case 'waterfall':
      return {
        type: 'waterfall',
        title: 'NOI Bridge ($K) - Base to Stabilized',
        data: [
          { name: 'Base NOI', Value: 1200 },
          { name: 'Rent Upside', Value: 340 },
          { name: 'Ancillary Rev', Value: 110 },
          { name: 'Vacancy Loss', Value: -95 },
          { name: 'OpEx Savings', Value: 85 },
          { name: 'Stabilized NOI', Value: 1640, isTotal: true },
        ],
      };

    case 'bullet':
      return {
        type: 'bullet',
        title: 'Q4 KPI Targets vs. Actual Performance',
        data: [
          { name: 'Revenue ($M)', actual: 8.4, target: 8.0, max: 10 },
          { name: 'Occupancy (%)', actual: 94, target: 92, max: 100 },
          { name: 'Client NPS', actual: 78, target: 75, max: 100 },
          { name: 'SLA On-Time (%)', actual: 98, target: 95, max: 100 },
        ],
      };

    case 'gauge':
      return {
        type: 'gauge',
        title: 'Portfolio Occupancy Health Index',
        unit: '%',
        min: 0,
        max: 100,
        data: [{ name: 'Occupancy Rate', value: 94.2 }],
      };

    case 'gantt':
      return {
        type: 'gantt',
        title: '6-Week Deal Due Diligence & Launch Schedule',
        data: [
          { name: 'Data Room Audit', start: 0, end: 10, owner: 'Modeling' },
          { name: 'Rent Roll & T-12', start: 6, end: 18, owner: 'FP&A' },
          { name: 'Market Comps & GIS', start: 12, end: 24, owner: 'Analytics' },
          { name: 'IC Memo & OM Deck', start: 20, end: 34, owner: 'Marketing' },
          { name: 'Final Lender Package', start: 30, end: 42, owner: 'Advisory' },
        ],
      };

    case 'sankey':
      return {
        type: 'sankey',
        title: 'Capital Allocation Flow ($M)',
        nodes: [
          { name: 'LP Equity' },
          { name: 'Senior Debt' },
          { name: 'Multifamily' },
          { name: 'Industrial' },
          { name: 'Data Centers' },
          { name: 'Cash Yield' },
          { name: 'Appreciation' },
        ],
        data: [
          { source: 'LP Equity', target: 'Multifamily', value: 45 },
          { source: 'LP Equity', target: 'Industrial', value: 30 },
          { source: 'LP Equity', target: 'Data Centers', value: 25 },
          { source: 'Senior Debt', target: 'Multifamily', value: 65 },
          { source: 'Senior Debt', target: 'Industrial', value: 45 },
          { source: 'Multifamily', target: 'Cash Yield', value: 60 },
          { source: 'Multifamily', target: 'Appreciation', value: 50 },
          { source: 'Industrial', target: 'Cash Yield', value: 42 },
          { source: 'Industrial', target: 'Appreciation', value: 33 },
          { source: 'Data Centers', target: 'Appreciation', value: 25 },
        ],
      };

    case 'treemap':
      return {
        type: 'treemap',
        title: 'Zoomable Portfolio Breakdown ($M AUM)',
        data: [
          {
            name: 'Multifamily',
            value: 180,
            children: [
              { name: 'Garden Style', value: 95 },
              { name: 'Mid-Rise', value: 55 },
              { name: 'Build-to-Rent', value: 30 },
            ],
          },
          {
            name: 'Industrial',
            value: 140,
            children: [
              { name: 'Last-Mile', value: 80 },
              { name: 'Cold Storage', value: 60 },
            ],
          },
          {
            name: 'Commercial',
            value: 90,
            children: [
              { name: 'Grocery-Anchored', value: 55 },
              { name: 'Medical Office', value: 35 },
            ],
          },
        ],
      };

    case 'sunburst':
      return {
        type: 'sunburst',
        title: 'Zoomable Revenue Mix by Region & Service',
        data: [
          {
            name: 'North America',
            children: [
              { name: 'Underwriting', value: 42 },
              { name: 'FP&A', value: 28 },
              { name: 'Web Studio', value: 22 },
            ],
          },
          {
            name: 'Europe',
            children: [
              { name: 'Asset Mgmt', value: 24 },
              { name: 'BI Dashboards', value: 18 },
            ],
          },
          {
            name: 'APAC',
            children: [
              { name: 'Financial Models', value: 16 },
              { name: 'Marketing OMs', value: 14 },
            ],
          },
        ],
      };

    case 'flowchart':
      return {
        type: 'flowchart',
        title: 'Automated Underwriting & Delivery Workflow',
        data: [
          { id: '1', label: '1. Raw Rent Roll & T-12', detail: 'Client uploads PDF/Excel statements to secure vault.' },
          { id: '2', label: '2. AI Extraction & QA', detail: 'Automated parsing verified by senior CRE analyst.' },
          { id: '3', label: '3. Dynamic 10-Yr Model', detail: 'Waterfall, debt sizing & sensitivity tables generated.' },
          { id: '4', label: '4. IC Memo & Live Link', detail: 'Executive deck & interactive dashboard delivered.' },
        ],
      };

    case 'decision-tree':
      return {
        type: 'decision-tree',
        title: 'Interactive Investment Screening Decision Tree',
        data: {
          label: 'Target IRR >= 15%?',
          detail: 'Initial underwriting hurdle rate check',
          yes: {
            label: 'DSCR >= 1.25x?',
            detail: 'Senior lender debt service coverage check',
            yes: { label: 'Proceed to LOI', detail: 'Submit non-binding Letter of Intent within 48h', outcome: 'approve' },
            no: { label: 'Restructure Debt', detail: 'Lower LTV or explore mezzanine tranche', outcome: 'review' },
          },
          no: {
            label: 'Value-Add Upside?',
            detail: 'Check renovation or rent mark-to-market potential',
            yes: { label: 'Re-Underwrite CapEx', detail: 'Model light value-add scenario', outcome: 'review' },
            no: { label: 'Pass on Deal', detail: 'Archive comps in deal database', outcome: 'reject' },
          },
        },
      };

    case 'choropleth':
    case 'drilldown-map':
      return {
        type: type,
        title: type === 'drilldown-map' ? 'Interactive US Regional Drill-Down Map' : 'US CRE Investment Activity Choropleth',
        data: [
          {
            name: 'West',
            value: 84,
            deals: 42,
            avgCap: '4.9%',
            markets: [
              { name: 'Phoenix, AZ', value: 92, growth: '+6.4%' },
              { name: 'Los Angeles, CA', value: 78, growth: '+3.1%' },
              { name: 'Seattle, WA', value: 81, growth: '+4.5%' },
            ],
          },
          {
            name: 'South & Sunbelt',
            value: 96,
            deals: 68,
            avgCap: '5.3%',
            markets: [
              { name: 'Dallas-FW, TX', value: 98, growth: '+7.8%' },
              { name: 'Austin, TX', value: 89, growth: '+5.9%' },
              { name: 'Atlanta, GA', value: 91, growth: '+6.2%' },
              { name: 'Miami, FL', value: 94, growth: '+7.1%' },
            ],
          },
          {
            name: 'Midwest',
            value: 67,
            deals: 29,
            avgCap: '6.5%',
            markets: [
              { name: 'Chicago, IL', value: 71, growth: '+2.8%' },
              { name: 'Columbus, OH', value: 74, growth: '+4.9%' },
              { name: 'Indianapolis, IN', value: 65, growth: '+4.1%' },
            ],
          },
          {
            name: 'Northeast',
            value: 76,
            deals: 37,
            avgCap: '5.4%',
            markets: [
              { name: 'New York, NY', value: 82, growth: '+3.6%' },
              { name: 'Boston, MA', value: 79, growth: '+4.2%' },
              { name: 'Newark / NJ', value: 73, growth: '+5.0%' },
            ],
          },
        ],
      };

    case 'wordcloud':
      return {
        type: 'wordcloud',
        title: 'Most Requested Client Capabilities (2026)',
        data: [
          { name: 'Financial Modeling', value: 98 },
          { name: 'Argus Enterprise', value: 88 },
          { name: 'AI Websites', value: 94 },
          { name: 'Power BI', value: 82 },
          { name: 'Waterfall Splits', value: 76 },
          { name: 'Offering Memos', value: 79 },
          { name: 'Rent Roll Audit', value: 74 },
          { name: 'FP&A', value: 70 },
          { name: 'Cap Rate Comps', value: 66 },
          { name: 'Debt Sizing', value: 64 },
          { name: 'Investor Reporting', value: 69 },
          { name: 'React Dashboards', value: 72 },
        ],
      };

    case 'mindmap':
    case 'collapsible-tree':
      return {
        type: type,
        title: type === 'mindmap' ? 'Interactive CRE Operations Mind Map' : 'Collapsible Portfolio & Service Tree',
        data: {
          name: 'Offshore Minds Hub',
          tag: 'Core',
          children: [
            {
              name: 'Acquisitions',
              tag: 'Deal Flow',
              children: [
                { name: '10-Yr DCF Models', tag: 'Excel/Argus' },
                { name: 'Rent Roll Scrubbing', tag: 'QA' },
                { name: 'Market Comps', tag: 'Research' },
              ],
            },
            {
              name: 'Asset Management',
              tag: 'Operations',
              children: [
                { name: 'Monthly Variance', tag: 'FP&A' },
                { name: 'LP Quarterly Decks', tag: 'Reporting' },
                { name: 'Debt Compliance', tag: 'Covenants' },
              ],
            },
            {
              name: 'Digital & AI',
              tag: 'Tech',
              children: [
                { name: 'AI-Fast Websites', tag: '7-Day Launch' },
                { name: 'BI Dashboards', tag: 'Live KPIs' },
              ],
            },
          ],
        },
      };

    case 'network':
      return {
        type: 'network',
        title: 'Interactive Ecosystem Force-Directed Graph',
        data: [
          { name: 'Offshore Pod', value: 45, category: 0 },
          { name: 'Acquisitions', value: 32, category: 1 },
          { name: 'Asset Mgmt', value: 32, category: 1 },
          { name: 'Web Studio', value: 30, category: 2 },
          { name: 'Power BI', value: 24, category: 2 },
          { name: 'Argus', value: 26, category: 1 },
          { name: 'LP Portal', value: 24, category: 0 },
        ],
        links: [
          { source: 'Offshore Pod', target: 'Acquisitions' },
          { source: 'Offshore Pod', target: 'Asset Mgmt' },
          { source: 'Offshore Pod', target: 'Web Studio' },
          { source: 'Offshore Pod', target: 'LP Portal' },
          { source: 'Acquisitions', target: 'Argus' },
          { source: 'Asset Mgmt', target: 'Power BI' },
          { source: 'Web Studio', target: 'LP Portal' },
          { source: 'Power BI', target: 'LP Portal' },
        ],
      };

    case 'bar-race':
      return {
        type: 'bar-race',
        title: 'Animated Bar Chart Race - Top Markets AUM ($B)',
        frames: ['2022', '2023', '2024', '2025', '2026'],
        data: [
          { name: 'Dallas-FW', values: [42, 51, 64, 78, 94] },
          { name: 'Atlanta', values: [38, 44, 53, 62, 74] },
          { name: 'Phoenix', values: [35, 46, 58, 70, 86] },
          { name: 'Miami', values: [29, 39, 52, 68, 82] },
          { name: 'Austin', values: [31, 37, 45, 51, 59] },
        ],
      };

    case 'motion-bubble':
      return {
        type: 'motion-bubble',
        title: 'Motion Bubble Chart - Yield vs. Growth (2022–2026)',
        frames: ['2022', '2023', '2024', '2025', '2026'],
        data: [
          { name: 'Multifamily', points: [[4.4, 8.2, 40], [4.9, 5.1, 44], [5.2, 4.2, 48], [5.1, 5.8, 52], [4.8, 7.1, 58]] },
          { name: 'Industrial', points: [[4.1, 11.4, 38], [4.6, 8.9, 45], [5.0, 7.4, 52], [5.2, 8.1, 56], [5.0, 9.2, 62]] },
          { name: 'Data Centers', points: [[5.2, 9.0, 22], [5.5, 11.2, 28], [5.4, 13.8, 36], [5.2, 15.4, 46], [5.1, 16.9, 54]] },
          { name: 'Retail', points: [[6.1, 3.2, 26], [6.4, 3.8, 27], [6.3, 4.4, 29], [6.0, 5.1, 31], [5.8, 5.6, 33]] },
        ],
      };

    case 'timeline':
      return {
        type: 'timeline',
        title: 'Interactive Offshore Pod Onboarding Timeline',
        data: [
          { period: 'Day 1–2', tag: 'Kickoff', title: 'Discovery & Data Access', summary: 'Align on templates, Argus/Excel standards, and secure VDR permissions.' },
          { period: 'Day 3–5', tag: 'Setup', title: 'Dedicated Pod Assigned', summary: 'Senior analyst + QC lead onboarded with your firm’s branding & SOPs.' },
          { period: 'Week 2', tag: 'Delivery', title: 'First Live Deal Models', summary: 'Underwriting models & IC memos delivered on 24–48h turnaround.' },
          { period: 'Month 1+', tag: 'Scale', title: 'Full Portfolio Automation', summary: 'Monthly variance reports, BI dashboards, and LP decks running smoothly.' },
        ],
      };

    case 'dashboard':
      return {
        type: 'dashboard',
        title: 'Interactive CRE Portfolio Filterable Dashboard',
        filters: ['All', 'Multifamily', 'Industrial', 'Retail'],
        data: [
          { name: 'Dallas Tower', category: 'Multifamily', noi: 4200, occupancy: 96, capRate: 5.1 },
          { name: 'Phoenix Logistics', category: 'Industrial', noi: 3850, occupancy: 98, capRate: 5.4 },
          { name: 'Atlanta Commons', category: 'Retail', noi: 2150, occupancy: 92, capRate: 6.1 },
          { name: 'Austin Flats', category: 'Multifamily', noi: 3400, occupancy: 95, capRate: 4.9 },
          { name: 'Midwest Hub', category: 'Industrial', noi: 4600, occupancy: 97, capRate: 5.6 },
        ],
      };

    case 'calculator':
      return {
        type: 'calculator',
        title: 'Interactive Real Estate Cap Rate & NOI Calculator',
        sliders: [
          { id: 'grossRent', label: 'Annual Gross Rent ($K)', min: 200, max: 5000, step: 50, defaultValue: 1500 },
          { id: 'opExRatio', label: 'Operating Expense Ratio (%)', min: 15, max: 60, step: 1, defaultValue: 35 },
          { id: 'purchasePrice', label: 'Purchase Price ($K)', min: 1000, max: 50000, step: 250, defaultValue: 18000 },
        ],
        data: [
          { name: 'Gross Rent', Value: 1500 },
          { name: 'OpEx', Value: 525 },
          { name: 'NOI', Value: 975 },
        ],
      };

    default:
      return {
        type: type || 'bar',
        title: 'Quarterly Performance',
        data: [
          { name: 'Q1', Value: 45 },
          { name: 'Q2', Value: 62 },
          { name: 'Q3', Value: 78 },
          { name: 'Q4', Value: 94 },
        ],
      };
  }
};
