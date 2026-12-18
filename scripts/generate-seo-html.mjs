import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const SITE_URL = 'https://offshoreminds.com';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const loadDataExport = (relativePath, exportName) => {
  const fullPath = path.join(ROOT, relativePath);
  const raw = fs.readFileSync(fullPath, 'utf8');

  // Replace ESM imports with lightweight stubs so Node can evaluate data arrays without Vite asset loaders
  const transformed = raw
    .replace(/import\s*\{([^}]+)\}\s*from\s*['"][^'"]+['"]\s*;?/g, (_, names) => {
      const vars = names
        .split(',')
        .map((n) => n.trim().split(/\s+as\s+/).pop().trim())
        .filter(Boolean)
        .map((n) => `${n} = () => ({})`)
        .join(', ');
      return vars ? `const ${vars};` : '';
    })
    .replace(/import\s+([A-Za-z0-9_$]+)\s+from\s*['"][^'"]+['"]\s*;?/g, 'const $1 = "";')
    .replace(/\bexport\s+(const|let|var|function)\s+/g, '$1 ');

  const fn = new Function(`${transformed}\nreturn ${exportName};`);
  return fn();
};

const clampDescription = (str = '', maxLen = 158) => {
  const clean = String(str).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 3);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
};

const buildRouteHtml = (template, { title, description, routePath }) => {
  const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
  const fullTitle = `${title} | Offshore Minds`;
  const url = `${SITE_URL}${cleanPath}`;
  const safeTitle = escapeHtml(fullTitle);
  const safeHeading = escapeHtml(title);
  const safeDesc = escapeHtml(clampDescription(description));
  const safeUrl = escapeHtml(url);

  return template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:url" content="${safeUrl}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<div\s+id="root"\s*><\/div>/i,
      `<div id="root"><main style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><h1>${safeHeading}</h1><p>${safeDesc}</p></main></div>`
    );
};

const main = () => {
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error(`Missing ${indexHtmlPath}. Run vite build first.`);
  }

  const template = fs.readFileSync(indexHtmlPath, 'utf8');

  const routes = [
    {
      routePath: '/about',
      title: 'About Us',
      description:
        'Learn about Offshore Minds, our mission, leadership team, and global real estate Knowledge Process Outsourcing (KPO) delivery model.',
    },
    {
      routePath: '/services',
      title: 'Services',
      description:
        'Explore Offshore Minds specialized CRE outsourcing services including financial analysis, accounting, asset management, financial modeling, analytics, and marketing.',
    },
    {
      routePath: '/services/website-services',
      title: 'Website & Digital Services',
      description:
        'Custom web design, CRE property portals, investor dashboards, and digital solutions built by Offshore Minds.',
    },
    {
      routePath: '/case-studies',
      title: 'Case Studies',
      description:
        'Discover how Offshore Minds helps commercial real estate firms scale underwriting, ARGUS modeling, accounting, and asset management.',
    },
    {
      routePath: '/blogs',
      title: 'Blog & Insights',
      description:
        'Read the latest insights on commercial real estate, financial modeling, accounting trends, and AI in CRE from the Offshore Minds team.',
    },
    {
      routePath: '/careers',
      title: 'Careers',
      description:
        'Join Offshore Minds and build your career in commercial real estate financial analysis, accounting, analytics, and KPO delivery.',
    },
    {
      routePath: '/contact',
      title: 'Contact Us',
      description:
        'Get in touch with Offshore Minds to start your 30-day risk-free trial or discuss dedicated real estate analyst and accounting pods.',
    },
    {
      routePath: '/offshoreminds-ai',
      title: 'OffshoreMinds.AI',
      description:
        'Explore OffshoreMinds.AI — AI-powered commercial real estate underwriting, lease abstraction, and financial intelligence workflows.',
    },
    {
      routePath: '/privacy-policy',
      title: 'Privacy Policy',
      description:
        'Read the Offshore Minds Privacy Policy detailing how we collect, use, and protect your personal and business information.',
    },
    {
      routePath: '/terms',
      title: 'Terms & Conditions',
      description:
        'Review the Offshore Minds Terms and Conditions governing the use of our website and Knowledge Process Outsourcing services.',
    },
    {
      routePath: '/disclaimers',
      title: 'Disclaimers',
      description:
        'Important legal and financial disclaimers regarding Offshore Minds website content, insights, and real estate advisory resources.',
    },
  ];

  // Add Services & Sub-Services
  const servicesData = loadDataExport('src/data/services.js', 'servicesData');
  for (const service of servicesData) {
    routes.push({
      routePath: `/services/${service.id}`,
      title: service.title,
      description: service.shortDescription || service.fullDescription,
    });
    if (Array.isArray(service.subServices)) {
      for (const sub of service.subServices) {
        routes.push({
          routePath: `/services/${service.id}/sub/${sub.id}`,
          title: `${sub.title} - ${service.title}`,
          description: sub.description || `${sub.title} services by Offshore Minds.`,
        });
      }
    }
  }

  // Add Case Studies
  const caseStudiesData = loadDataExport('src/data/caseStudies.js', 'caseStudiesData');
  for (const study of caseStudiesData) {
    const desc =
      study.summary ||
      study.challenge ||
      `Case study: ${study.title} by Offshore Minds.`;
    routes.push({
      routePath: `/case-studies/${study.id}`,
      title: study.title,
      description: desc,
    });
    const slug = slugify(study.title);
    if (slug) {
      routes.push({
        routePath: `/case-studies/${slug}`,
        title: study.title,
        description: desc,
      });
    }
  }

  // Add Static Blogs
  const blogsData = loadDataExport('src/data/blogs.js', 'blogsData');
  for (const post of blogsData) {
    const slug = post.slug || slugify(post.title) || String(post.id);
    routes.push({
      routePath: `/blogs/${slug}`,
      title: post.title,
      description: post.excerpt || `Read ${post.title} on Offshore Minds Insights.`,
    });
  }

  // Also inject semantic H1 fallback into root dist/index.html for crawlers
  const rootHtml = template.replace(
    /<div\s+id="root"\s*><\/div>/i,
    '<div id="root"><main style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden"><h1>Offshore Minds | Real Estate Knowledge Process Outsourcing</h1></main></div>'
  );
  fs.writeFileSync(indexHtmlPath, rootHtml, 'utf8');

  let count = 0;
  for (const route of routes) {
    const rel = route.routePath.replace(/^\/+/, '');
    if (!rel) continue;
    const outDir = path.join(DIST_DIR, rel);
    fs.mkdirSync(outDir, { recursive: true });
    const html = buildRouteHtml(template, route);
    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
    count++;
  }

  console.log(`Generated ${count} per-route SEO HTML files in dist/`);
};

main();
