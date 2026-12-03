import mammoth from 'mammoth';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from 'docx';

const encodeChart = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
const decodeChart = (str) => JSON.parse(decodeURIComponent(escape(atob(str))));

const SUPPORTED_CHART_TYPES = [
  'bar',
  'line',
  'area',
  'pie',
  'donut',
  'stacked-bar',
  'combo',
  'radar',
  'scatter',
  'funnel',
  'waterfall',
];

const parseNumber = (raw) => {
  if (typeof raw === 'number') return raw;
  const cleaned = String(raw || '')
    .replace(/[$,%\s,]/g, '')
    .trim();
  const num = Number(cleaned);
  return Number.isFinite(num) && cleaned !== '' ? num : 0;
};

const buildChartPlaceholderHtml = (chartData) => {
  const encoded = encodeChart(chartData);
  const safeTitle = String(chartData.title || 'Untitled').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<div class="custom-chart-placeholder relative group my-8" data-chart="${encoded}" contenteditable="false"><div class="pointer-events-none p-8 font-bold text-bloom-text-muted text-center border-2 border-dashed border-white/10 rounded-2xl">[Interactive Chart: ${safeTitle}]</div></div>`;
};

const tableToChartData = (tableEl, chartType = 'bar', chartTitle = 'Data Chart') => {
  const rows = Array.from(tableEl.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.querySelectorAll('th, td')).map((cell) => cell.textContent?.trim() || '')
  );

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell !== ''));
  if (nonEmptyRows.length < 2) return null;

  const headers = nonEmptyRows[0];
  const seriesKeys = headers.slice(1).map((h, i) => h || `Series ${i + 1}`);
  if (seriesKeys.length === 0) return null;

  const normalizedType = SUPPORTED_CHART_TYPES.includes(chartType.toLowerCase())
    ? chartType.toLowerCase()
    : 'bar';

  const data = nonEmptyRows.slice(1).map((row) => {
    const point = { name: row[0] || 'Item' };
    seriesKeys.forEach((key, idx) => {
      point[key] = parseNumber(row[idx + 1]);
    });
    return point;
  });

  const seriesConfig = {};
  seriesKeys.forEach((key) => {
    seriesConfig[key] = {
      type: normalizedType === 'combo' ? 'bar' : normalizedType,
      yAxisId: 'left',
    };
  });

  return {
    type: normalizedType,
    title: chartTitle,
    isStacked: normalizedType === 'stacked-bar',
    data,
    seriesConfig,
  };
};

/**
 * Import a .docx Word file and convert headings, paragraphs, lists, metadata,
 * and Word tables / [CHART: ...] markers into Offshore Minds blog format.
 */
export const importWordToBlog = async (file) => {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const parser = new DOMParser();
  const doc = parser.parseFromString(result.value, 'text/html');

  const meta = {
    title: '',
    excerpt: '',
    category: '',
    author: '',
    keywords: '',
    linkedInUrl: '',
  };

  let chartsImported = 0;
  let pendingChartMeta = null;
  let lastHeadingText = '';

  const children = Array.from(doc.body.children);
  const toRemove = [];

  for (let i = 0; i < children.length; i++) {
    const el = children[i];
    const text = el.textContent?.trim() || '';

    // 1. Metadata extraction from top Key: Value lines (within first 10 blocks)
    if (i < 10 && /^(title|category|author|excerpt|summary|keywords|tags|linkedin|linkedin url)\s*:/i.test(text)) {
      const colonIdx = text.indexOf(':');
      const key = text.slice(0, colonIdx).trim().toLowerCase();
      const val = text.slice(colonIdx + 1).trim();
      if (key === 'title' && val) meta.title = val;
      else if (key === 'category' && val) meta.category = val;
      else if (key === 'author' && val) meta.author = val;
      else if ((key === 'excerpt' || key === 'summary') && val) meta.excerpt = val;
      else if ((key === 'keywords' || key === 'tags') && val) meta.keywords = val;
      else if ((key === 'linkedin' || key === 'linkedin url') && val) meta.linkedInUrl = val;
      toRemove.push(el);
      continue;
    }

    // 2. Detect [CHART: type | title] marker before a table
    const chartMarkerMatch = text.match(/^\[CHART:\s*([^|\]]+)(?:\|\s*([^\]]+))?\]$/i);
    if (chartMarkerMatch) {
      pendingChartMeta = {
        type: chartMarkerMatch[1].trim().toLowerCase(),
        title: (chartMarkerMatch[2] || '').trim(),
      };
      toRemove.push(el);
      continue;
    }

    // 3. Detect [CHART_JSON] ... [/CHART_JSON] or single-block JSON
    const jsonBlockMatch = text.match(/^\[CHART_JSON\]\s*([\s\S]+?)\s*\[\/CHART_JSON\]$/i);
    if (jsonBlockMatch) {
      try {
        const parsed = JSON.parse(jsonBlockMatch[1]);
        const wrapper = doc.createElement('div');
        wrapper.innerHTML = buildChartPlaceholderHtml(parsed);
        el.replaceWith(wrapper.firstChild);
        chartsImported++;
        continue;
      } catch (_) {}
    }

    // 4. Track headings for fallback chart title + fallback blog title
    if (/^H[1-3]$/.test(el.tagName)) {
      lastHeadingText = text;
      if (!meta.title && el.tagName === 'H1') {
        meta.title = text;
        toRemove.push(el);
        continue;
      }
    }

    // 5. Convert any Word <table> directly into an Interactive ChartBlot!
    if (el.tagName === 'TABLE') {
      const cType = pendingChartMeta?.type || 'bar';
      const cTitle = pendingChartMeta?.title || lastHeadingText || 'Imported Data Chart';
      const chartData = tableToChartData(el, cType, cTitle);
      pendingChartMeta = null;

      if (chartData) {
        const wrapper = doc.createElement('div');
        wrapper.innerHTML = buildChartPlaceholderHtml(chartData);
        el.replaceWith(wrapper.firstChild);
        chartsImported++;
        continue;
      }
    }
  }

  toRemove.forEach((el) => el.remove());

  // Fallback title from filename if not found in document
  if (!meta.title && file?.name) {
    meta.title = file.name.replace(/\.docx?$/i, '').replace(/[-_]+/g, ' ').trim();
  }

  // Fallback excerpt from first non-empty paragraph if not specified
  if (!meta.excerpt) {
    const firstP = Array.from(doc.body.querySelectorAll('p')).find(
      (p) => p.textContent?.trim().length > 20
    );
    if (firstP) {
      const txt = firstP.textContent.trim();
      meta.excerpt = txt.length > 180 ? `${txt.slice(0, 177)}...` : txt;
    }
  }

  return {
    ...meta,
    content: doc.body.innerHTML,
    chartsImported,
    warnings: result.messages || [],
  };
};

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const makeWordTableFromChart = (chartData) => {
  const rowsData = Array.isArray(chartData.data) ? chartData.data : [];
  if (rowsData.length === 0) return null;

  const keys = Object.keys(rowsData[0]).filter((k) => k !== 'name' && k !== 'isTotal');
  const headers = ['Category', ...keys];

  const borderStyle = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };

  const tableRows = [
    new TableRow({
      tableHeader: true,
      children: headers.map(
        (h) =>
          new TableCell({
            shading: { fill: '5D5CDE' },
            borders: { top: borderStyle, bottom: borderStyle, left: borderStyle, right: borderStyle },
            children: [
              new Paragraph({
                children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 20 })],
              }),
            ],
          })
      ),
    }),
    ...rowsData.map(
      (pt) =>
        new TableRow({
          children: [
            new TableCell({
              borders: { top: borderStyle, bottom: borderStyle, left: borderStyle, right: borderStyle },
              children: [new Paragraph({ children: [new TextRun({ text: String(pt.name ?? ''), size: 20 })] })],
            }),
            ...keys.map(
              (k) =>
                new TableCell({
                  borders: { top: borderStyle, bottom: borderStyle, left: borderStyle, right: borderStyle },
                  children: [
                    new Paragraph({ children: [new TextRun({ text: String(pt[k] ?? ''), size: 20 })] }),
                  ],
                })
            ),
          ],
        })
    ),
  ];

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: tableRows,
  });
};

/**
 * Export the current blog (title, metadata, content, and interactive charts as editable Word tables)
 * into a structured .docx Word file.
 */
export const exportBlogToWord = async (formData, filenameSlug = 'blog-post') => {
  const docChildren = [];

  // Structured Metadata Header (re-importable 1:1)
  const metaLines = [
    ['Title', formData.title || 'Untitled Blog Post'],
    ['Category', formData.category || 'Market Trends & Analytics'],
    ['Author', formData.author || 'Admin'],
    ['Excerpt', formData.excerpt || ''],
    ['Keywords', formData.keywords || ''],
    ...(formData.linkedInUrl ? [['LinkedIn', formData.linkedInUrl]] : []),
  ];

  metaLines.forEach(([k, v]) => {
    docChildren.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({ text: `${k}: `, bold: true, color: '5D5CDE', size: 22 }),
          new TextRun({ text: v, size: 22 }),
        ],
      })
    );
  });

  docChildren.push(new Paragraph({ text: '', spacing: { after: 200 } }));

  // Parse HTML body into Word paragraphs, headings, lists, and chart tables
  const parser = new DOMParser();
  const parsed = parser.parseFromString(formData.content || '', 'text/html');

  const processNode = (node) => {
    if (node.nodeType !== 1) return;
    const tag = node.tagName;

    // Chart Embed
    if (node.classList?.contains('custom-chart-placeholder')) {
      const raw = node.getAttribute('data-chart');
      if (raw) {
        try {
          const chartData = decodeChart(raw);
          docChildren.push(
            new Paragraph({
              spacing: { before: 160, after: 80 },
              children: [
                new TextRun({
                  text: `[CHART: ${chartData.type || 'bar'} | ${chartData.title || 'Data Chart'}]`,
                  bold: true,
                  color: '5D5CDE',
                  size: 20,
                }),
              ],
            })
          );

          const tbl = makeWordTableFromChart(chartData);
          if (tbl) {
            docChildren.push(tbl);
            docChildren.push(new Paragraph({ text: '', spacing: { after: 160 } }));
          } else {
            docChildren.push(
              new Paragraph({
                spacing: { after: 160 },
                children: [
                  new TextRun({
                    text: `[CHART_JSON]${JSON.stringify(chartData)}[/CHART_JSON]`,
                    size: 18,
                  }),
                ],
              })
            );
          }
        } catch (_) {}
      }
      return;
    }

    if (tag === 'H1') {
      docChildren.push(
        new Paragraph({
          text: node.textContent?.trim() || '',
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        })
      );
    } else if (tag === 'H2') {
      docChildren.push(
        new Paragraph({
          text: node.textContent?.trim() || '',
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
        })
      );
    } else if (tag === 'H3') {
      docChildren.push(
        new Paragraph({
          text: node.textContent?.trim() || '',
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 160, after: 80 },
        })
      );
    } else if (tag === 'UL' || tag === 'OL') {
      Array.from(node.querySelectorAll('li')).forEach((li) => {
        docChildren.push(
          new Paragraph({
            text: li.textContent?.trim() || '',
            bullet: { level: 0 },
            spacing: { after: 60 },
          })
        );
      });
    } else if (tag === 'BLOCKQUOTE') {
      docChildren.push(
        new Paragraph({
          spacing: { before: 120, after: 120 },
          children: [new TextRun({ text: node.textContent?.trim() || '', italics: true, color: '475569' })],
        })
      );
    } else if (tag === 'P') {
      const txt = node.textContent?.trim();
      if (txt) {
        docChildren.push(
          new Paragraph({
            text: txt,
            spacing: { after: 120 },
          })
        );
      }
    } else {
      Array.from(node.children).forEach(processNode);
    }
  };

  Array.from(parsed.body.children).forEach(processNode);

  const wordDoc = new Document({
    sections: [{ children: docChildren }],
  });

  const blob = await Packer.toBlob(wordDoc);
  triggerDownload(blob, `${filenameSlug || 'blog-post'}.docx`);
};

/**
 * Download a ready-to-fill Word (.docx) template with sample headings & chart table.
 */
export const downloadWordTemplate = async () => {
  const sampleData = {
    title: '2026 Commercial Real Estate Outlook',
    category: 'Market Trends & Analytics',
    author: 'Offshore Minds Research',
    excerpt: 'Key cap rate shifts, rent growth projections, and AI underwriting trends across major U.S. markets.',
    keywords: 'CRE, Financial Modeling, Cap Rates, 2026 Outlook',
    content: `
      <h2>Executive Overview</h2>
      <p>Replace this paragraph with your analysis. Any headings, bullet lists, and tables in this Word document will automatically import into the Offshore Minds Blog Studio.</p>
      <ul>
        <li>Multifamily absorption remains resilient in Sunbelt submarkets</li>
        <li>Industrial logistics yields stabilize near 5.4%</li>
      </ul>
      <div class="custom-chart-placeholder" data-chart="${encodeChart({
        type: 'bar',
        title: 'Projected NOI Growth by Asset Class (%)',
        isStacked: false,
        data: [
          { name: 'Multifamily', '2025': 3.8, '2026': 4.6 },
          { name: 'Industrial', '2025': 4.5, '2026': 5.2 },
          { name: 'Retail', '2025': 2.4, '2026': 3.1 },
          { name: 'Self-Storage', '2025': 3.2, '2026': 4.0 },
        ],
        seriesConfig: {
          '2025': { type: 'bar', yAxisId: 'left' },
          '2026': { type: 'bar', yAxisId: 'left' },
        },
      })}"></div>
      <h2>Key Takeaways</h2>
      <p>Add more sections or duplicate the [CHART: bar | Title] + Table pattern above to auto-generate multiple interactive charts on import.</p>
    `,
  };

  await exportBlogToWord(sampleData, 'offshore-minds-blog-template');
};
