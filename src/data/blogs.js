import cover from "../assets/cover.webp";
import { getChartTemplate } from "./chartTemplates";

const encodeChartTag = (type, customTitle) => {
    const payload = getChartTemplate(type);
    if (customTitle) payload.title = customTitle;
    const json = JSON.stringify(payload);
    // Use TextEncoder-safe base64 encoding compatible with browser & SSR
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    const b64 = btoa(bin);
    return `<div class="custom-chart-placeholder" data-chart="${b64}"></div>`;
};

export const blogsData = [
    {
        id: 1,
        title: "Artificial Intelligence in Commercial Real Estate: The 2025 Breakthrough",
        excerpt: "The commercial real estate (CRE) industry in the U.S. is experiencing one of the most transformative periods in its history, driven by the explosive rise of Artificial Intelligence (AI). Once considered a futuristic tool, AI is now a practical, revenue-generating asset embedded into investment, operations, and tenant engagement strategies...",
        content: "<p>The commercial real estate (CRE) industry in the U.S. is experiencing one of the most transformative periods in its history, driven by the explosive rise of Artificial Intelligence (AI). Once considered a futuristic tool, AI is now a practical, revenue-generating asset embedded into investment, operations, and tenant engagement strategies.</p><p><strong>Key areas of impact include:</strong></p><ul><li>Predictive Analytics for Investment</li><li>Automated Property Management</li><li>Enhanced Tenant Experiences</li></ul><p>As we move towards 2025, the adoption of AI is no longer optional but a competitive necessity for major CRE players.</p>",
        image: cover,
        category: "Market Trends & Analytics",
        date: "Oct 12, 2024",
        author: "Sarah J.",
        keywords: ["AI", "commercial real estate", "technology", "analytics"],
        linkedInUrl: "https://www.linkedin.com/pulse/artificial-intelligence-commercial-real-estate-2025-breakthrough/"
    },
    {
        id: 2,
        title: "Why Investors Are More Interested in Multifamily Assets",
        excerpt: "Multifamily real estate remains a top investor choice thanks to steady demand, resilient cash flow, and rising rents, even during downturns. Unlike office properties, it benefits from housing shortages and demographic tailwinds. Despite growing supply, strong fundamentals and accessible financing keep the sector appealing...",
        content: "<p>Multifamily real estate remains a top investor choice thanks to steady demand, resilient cash flow, and rising rents, even during downturns. Unlike office properties, it benefits from housing shortages and demographic tailwinds.</p><p>Despite growing supply, strong fundamentals and accessible financing keep the sector appealing. Investors are increasingly looking at secondary markets where yields are higher and growth potential is significant.</p>",
        image: cover,
        category: "Real Estate Financial Analysis",
        date: "Sep 28, 2024",
        author: "Mike R.",
        keywords: ["multifamily", "investment", "financial analysis", "market trends"]
    },
    {
        id: 3,
        title: "Cap Rate Trends in U.S. Hospitality: What Investors Are Paying",
        excerpt: "The U.S. hospitality sector in 2025 shows a complex investment landscape with stabilized cap rates and normalized debt costs around 6.0%–6.5%. Investor confidence is strong, but the market remains bifurcated, premium assets in prime locations command significantly higher pricing than secondary or tertiary properties.",
        content: "<p>The U.S. hospitality sector in 2025 shows a complex investment landscape with stabilized cap rates and normalized debt costs around 6.0%–6.5%. Investor confidence is strong, but the market remains bifurcated.</p><p><strong>Current Trends:</strong></p><ul><li>Premium assets in prime locations command significantly higher pricing.</li><li>Secondary or tertiary properties face more pricing pressure.</li><li>Operational efficiency is key to maintaining margins.</li></ul>",
        image: cover,
        category: "Financial Modeling",
        date: "Sep 15, 2024",
        author: "Jessica T.",
        keywords: ["cap rates", "hospitality", "valuation", "financial modeling"]
    },
    {
        id: 4,
        title: "Understanding GAAP Compliance in Real Estate Accounting",
        excerpt: "Navigating the complexities of Generally Accepted Accounting Principles (GAAP) is crucial for real estate firms. This comprehensive guide covers revenue recognition, lease accounting standards, and best practices for maintaining compliance in an evolving regulatory landscape.",
        content: "<p>Navigating the complexities of Generally Accepted Accounting Principles (GAAP) is crucial for real estate firms. This comprehensive guide covers revenue recognition, lease accounting standards, and best practices for maintaining compliance in an evolving regulatory landscape.</p><p>Ensuring compliance not only mitigates risk but also builds trust with investors and stakeholders.</p>",
        image: cover,
        category: "Accounting & Compliance",
        date: "Aug 22, 2024",
        author: "David L.",
        keywords: ["GAAP", "compliance", "accounting", "regulations"]
    },
    {
        id: 5,
        title: "The Benefits of Outsourcing Real Estate Financial Analysis",
        excerpt: "Discover how outsourcing financial analysis can transform your real estate operations. From cost savings to access to specialized expertise, learn why leading firms are partnering with KPO providers to scale their analytical capabilities.",
        content: "<p>Discover how outsourcing financial analysis can transform your real estate operations. From cost savings to access to specialized expertise, learn why leading firms are partnering with KPO providers to scale their analytical capabilities.</p><p><strong>Benefits:</strong></p><ul><li>Cost Reduction</li><li>Scalability</li><li>Access to Talent</li></ul>",
        image: cover,
        category: "Outsourcing Insights",
        date: "Aug 10, 2024",
        author: "Rachel M.",
        keywords: ["outsourcing", "KPO", "efficiency", "cost savings"]
    },
    {
        id: 6,
        title: "Advanced Asset Management Strategies for 2025",
        excerpt: "Explore cutting-edge asset management techniques that are reshaping the real estate industry. From predictive analytics to automated reporting, discover how technology is enabling better decision-making and improved portfolio performance.",
        content: "<p>Explore cutting-edge asset management techniques that are reshaping the real estate industry. From predictive analytics to automated reporting, discover how technology is enabling better decision-making and improved portfolio performance.</p><p>Technology is no longer just a support function; it is a driver of value.</p>",
        image: cover,
        category: "Asset Management",
        date: "Jul 28, 2024",
        author: "Thomas K.",
        keywords: ["asset management", "portfolio", "analytics", "strategy"]
    },
    {
        id: 7,
        title: "2026 CRE & AI Interactive Analytics Showcase",
        excerpt: "A complete live showcase of interactive charts, statistical models, flow diagrams, maps, timelines, filterable dashboards, and real estate ROI calculators embedded directly inside an Offshore Minds article.",
        content: [
            "<p>Modern institutional research shouldn't rely on static screenshots. Below is a live, interactive showcase demonstrating how <strong>Offshore Minds</strong> embeds dynamic data stories, financial calculators, and visual workflows directly into our articles.</p>",
            "<h2>1. Market Performance &amp; Capital Flows</h2>",
            "<p>Compare regional absorption, stacked quarterly revenue, and capital allocation across asset classes using interactive hover tooltips and Visual/Data toggles.</p>",
            encodeChartTag("stacked-bar"),
            encodeChartTag("sankey"),
            "<h2>2. Statistical &amp; Risk Distribution</h2>",
            "<p>Evaluate deal pipelines, NOI bridges, cap rate spreads, and portfolio occupancy health in real time.</p>",
            encodeChartTag("waterfall"),
            encodeChartTag("funnel"),
            encodeChartTag("gauge"),
            encodeChartTag("heatmap"),
            "<h2>3. Hierarchies, Workflows &amp; Decision Trees</h2>",
            "<p>Click to zoom into Treemaps and Sunbursts, or walk through interactive underwriting decision trees and mind maps.</p>",
            encodeChartTag("treemap"),
            encodeChartTag("sunburst"),
            encodeChartTag("decision-tree"),
            encodeChartTag("mindmap"),
            "<h2>4. Dynamic Races, Maps, Dashboards &amp; Live Calculators</h2>",
            "<p>Press Play on the animated race, filter portfolio assets by category, drill down into regional markets, or drag the sliders below to calculate NOI and Cap Rate live.</p>",
            encodeChartTag("bar-race"),
            encodeChartTag("drilldown-map"),
            encodeChartTag("dashboard"),
            encodeChartTag("calculator"),
            encodeChartTag("timeline"),
            encodeChartTag("wordcloud"),
        ].join(""),
        image: cover,
        category: "Market Trends & Analytics",
        date: "Nov 29, 2026",
        author: "Offshore Minds Research",
        keywords: ["interactive charts", "CRE analytics", "dashboard", "calculator", "data visualization"]
    }
];

export const blogCategories = [
    "All",
    "Real Estate Financial Analysis",
    "Financial Modeling",
    "Investment Underwriting",
    "Accounting & Compliance",
    "Asset Management",
    "Market Trends & Analytics",
    "Marketing & Pitch Decks",
    "Website & AI Solutions",
    "Outsourcing Insights"
];
