import { db } from '../firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

import rahulImg from '../assets/Rahul.webp';
import gayana from '../assets/Gayana.webp';
import sanjitImg from '../assets/sanjit.webp';
import JapnahImg from '../assets/Japnah.webp';
import Sythum from '../assets/AC/Sythum shah.webp';

export const DEFAULT_TESTIMONIALS = [
    {
        id: 'rev-1',
        name: "Brooks Whiteside, CEO",
        role: "Retail Unit Underwriting and Modeling",
        text: "This was my first experience with outsourcing, and I was pleasantly surprised by how well they understood the market and business landscape in the USA, despite not being physically present here. I can confidently say they are experts in their field. The team is highly capable and responsive, making them a pleasure to work with. I would definitely hire them again for my next project.",
        rating: 5,
    },
    {
        id: 'rev-2',
        name: "Kevin Hollins, CEO",
        role: "Office Underwriting and Valuation",
        text: "Offshore Minds' team is highly responsive and professional, allowing us to focus on other priorities. Their unwavering commitment to excellence raises our operational efficiency in every project. With expert analysis and proactive process improvements, they streamline workflows and spark innovative growth. This partnership has boosted our productivity while fostering a culture of trust and forward-thinking innovation",
        rating: 5,
    },
    {
        id: 'rev-3',
        name: "Jack Stone, CEO",
        role: "Multifamily Underwriting and Modeling",
        text: "Offshore Minds is extremely responsive and a valuable partner on our team. They consistently handle diverse analytical and research tasks with expertise and adapt quickly to feedback. Their collaborative spirit and commitment to excellence have truly elevated our workflow. I highly recommend Offshore Minds for any organization seeking a reliable and forward-thinking partner.",
        rating: 5,
    },
    {
        id: 'rev-4',
        name: "Jason Friedland, Owner",
        role: "Argus Modeling and Analysis",
        text: "Working on the project with Offshore Minds has been a highly positive experience. Their analytical expertise and proactive problem-solving streamlined our processes and boosted our operational efficiency. The team quickly adapted to feedback at every stage, ensuring high standards were maintained throughout, and their commitment to excellence allowed us to focus on strategic priorities.",
        rating: 5,
    },
    {
        id: 'rev-5',
        name: "Ameen Ascha, Vice President",
        role: "Argus Excel Integration Model",
        text: "I was thoroughly impressed by the Offshore Mind team’s exceptional proficiency in Excel and their extensive knowledge of commercial real estate. Their expertise was an invaluable asset to my project. They not only completed the task with great thoroughness but also delivered it in a timely manner. I highly recommend their services!",
        rating: 5,
    },
    {
        id: 'rev-6',
        name: "Priscilla Mukiibi, Project Manager",
        role: "Underwriting Excel Template",
        text: "The Offshore Minds team excels in customer service, consistently striving to meet your needs. They are highly responsive and adept at incorporating feedback. I am confident they will continue to thrive in this industry.",
        rating: 5,
    },
];

export const DEFAULT_TEAM_EXPERTS = [
    {
        id: 'exp-1',
        name: "Rahul Kathuria",
        role: "Co-founder, CEO",
        image: rahulImg,
        linkedin: "https://www.linkedin.com/in/rahul-kathuria-50b651159",
        bio: "With over five years of hands-on experience across the investment landscape, spanning roles as a General Partner, Limited Partner, broker, and developer, I bring a practical, multi-dimensional understanding of what high-performing real estate and finance firms need to scale with precision. As Co-Founder and CEO of Offshore Minds, I lead our Client Partnerships and Marketing strategy, ensuring clients don’t just outsource tasks, they unlock strategic growth. My role centers on transforming operational inefficiencies into streamlined solutions that enhance performance, reduce overhead, and empower teams to focus on what truly moves the needle",
    },
    {
        id: 'exp-2',
        name: "Gyanasarathi Pradhan",
        role: "Partner, COO",
        image: gayana,
        linkedin: "https://www.linkedin.com/in/gyanasarathi/",
        bio: "GP is a real estate investment professional with 7+ years of experience across all major asset classes, including multifamily, commercial, hospitality, and renewable energy. As Partner & COO at Offshore Minds, he leads outsourcing and advisory services for real estate and finance firms globally. With strong expertise in investment analysis, financial modeling, deal structuring, and capital markets, and an MBA in Finance & Business Analytics, GP specializes in transforming complex financial data into clear, strategic insights that help clients scale confidently.",
    },
    {
        id: 'exp-3',
        name: "Sanjit Khaus",
        role: "Senior Accountant",
        image: sanjitImg,
        linkedin: "#",
        bio: "Sanjit Khuas is a Cost Management Accountant (CMA) with 5 years of experience in accounting and finance. He is skilled in NetSuite, QuickBooks, Xero, Odoo, and payroll systems like Gusto, ADP, and Rippling. With strong expertise in property accounting and experience across real estate, e-commerce, retail, construction, and non-profits, Sanjit is known for his analytical mindset, clear communication, and efficient process management.",
    },
    {
        id: 'exp-4',
        name: "Japnah Gambhir",
        role: "Senior Manager (CRE)",
        image: JapnahImg,
        linkedin: "#",
        bio: "Japnah Gambhir brings 7+ years of experience in commercial and residential real estate, with expertise across asset classes including Office, Retail, Industrial, Multifamily, Student Housing, Storage, Data Centers, and Land. She is highly skilled in tools such as Excel, RedIQ, Argus, CoStar, RealPage, AppFolio, and Yardi, and has worked with leading firms like JLL, Newmark, Colliers, and Brookfield. Known for her in-depth research, strategic insights, and strong project management, Japnah consistently delivers enhanced property performance and client satisfaction.",
    },
    {
        id: 'exp-5',
        name: "Satyam Sah",
        role: "Senior Financial Analyst",
        image: Sythum,
        linkedin: "#",
        bio: "Satyam specializes in institutional-grade financial analysis. From underwriting new acquisitions to complex sensitivity analysis, he provides the data-driven support our clients need to make informed decisions.",
    },
];

const TESTIMONIALS_CACHE_KEY = 'offshore_testimonials_cache';
const TEAM_EXPERTS_CACHE_KEY = 'offshore_team_experts_cache';

export const getCachedTestimonials = () => {
    try {
        const raw = localStorage.getItem(TESTIMONIALS_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (_) {}
    return DEFAULT_TESTIMONIALS;
};

export const getTestimonials = async () => {
    try {
        const snap = await getDoc(doc(db, 'siteSettings', 'testimonials'));
        if (snap.exists() && Array.isArray(snap.data()?.items) && snap.data().items.length > 0) {
            const items = snap.data().items;
            try {
                localStorage.setItem(TESTIMONIALS_CACHE_KEY, JSON.stringify(items));
            } catch (_) {}
            return items;
        }
    } catch (e) {
        console.warn('Could not load testimonials from Firestore:', e);
    }
    return getCachedTestimonials();
};

export const saveTestimonials = async (items) => {
    await setDoc(
        doc(db, 'siteSettings', 'testimonials'),
        { items, updatedAt: serverTimestamp() },
        { merge: true }
    );
    try {
        localStorage.setItem(TESTIMONIALS_CACHE_KEY, JSON.stringify(items));
    } catch (_) {}
};

export const getCachedTeamExperts = () => {
    try {
        const raw = localStorage.getItem(TEAM_EXPERTS_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (_) {}
    return DEFAULT_TEAM_EXPERTS;
};

export const getTeamExperts = async () => {
    try {
        const snap = await getDoc(doc(db, 'siteSettings', 'teamExperts'));
        if (snap.exists() && Array.isArray(snap.data()?.items) && snap.data().items.length > 0) {
            const items = snap.data().items;
            try {
                localStorage.setItem(TEAM_EXPERTS_CACHE_KEY, JSON.stringify(items));
            } catch (_) {}
            return items;
        }
    } catch (e) {
        console.warn('Could not load team experts from Firestore:', e);
    }
    return getCachedTeamExperts();
};

export const saveTeamExperts = async (items) => {
    await setDoc(
        doc(db, 'siteSettings', 'teamExperts'),
        { items, updatedAt: serverTimestamp() },
        { merge: true }
    );
    try {
        localStorage.setItem(TEAM_EXPERTS_CACHE_KEY, JSON.stringify(items));
    } catch (_) {}
};

export const DEFAULT_FOOTER_DIRECTORY = [
    {
        id: 'software-support',
        label: 'Software we support',
        items: [
            { id: 'sw-1', label: 'Yardi', url: '/services/accounting-services' },
            { id: 'sw-2', label: 'MRI', url: '/services/accounting-services' },
            { id: 'sw-3', label: 'AppFolio', url: '/services/accounting-services' },
            { id: 'sw-4', label: 'RealPage', url: '/services/accounting-services' },
            { id: 'sw-5', label: 'QuickBooks', url: '/services/accounting-services' },
            { id: 'sw-6', label: 'Property Matrix', url: '/services/accounting-services' },
            { id: 'sw-7', label: 'redIQ', url: '/services/financial-services' },
            { id: 'sw-8', label: 'Propertyware', url: '/services/accounting-services' },
            { id: 'sw-9', label: 'ResMan', url: '/services/accounting-services' },
            { id: 'sw-10', label: 'Rent Manager', url: '/services/accounting-services' },
            { id: 'sw-11', label: 'Buildium', url: '/services/accounting-services' },
            { id: 'sw-12', label: 'Procore', url: '/services/asset-management' },
            { id: 'sw-13', label: 'Entrata', url: '/services/accounting-services' },
        ],
    },
    {
        id: 'property-types',
        label: 'Property types',
        items: [
            { id: 'pt-1', label: 'Multifamily', url: '/services/financial-services' },
            { id: 'pt-2', label: 'Student Housing', url: '/services/financial-services' },
            { id: 'pt-3', label: 'Senior Living', url: '/services/financial-services' },
            { id: 'pt-4', label: 'Office', url: '/services/financial-services' },
            { id: 'pt-5', label: 'Industrial', url: '/services/financial-services' },
            { id: 'pt-6', label: 'Retail', url: '/services/financial-services' },
            { id: 'pt-7', label: 'HOA & Condo', url: '/services/accounting-services' },
        ],
    },
    {
        id: 'who-we-serve',
        label: 'Who we serve',
        items: [
            { id: 'ws-1', label: 'Developers', url: '/services' },
            { id: 'ws-2', label: 'Private Equity Funds', url: '/services/financial-services' },
            { id: 'ws-3', label: 'Family Offices', url: '/services/asset-management' },
            { id: 'ws-4', label: 'REITs', url: '/services/financial-modeling' },
            { id: 'ws-5', label: 'Debt Funds & Private Credit', url: '/services/financial-services' },
            { id: 'ws-6', label: 'Property Managers', url: '/services/accounting-services' },
            { id: 'ws-7', label: 'CRE Brokers', url: '/services/marketing' },
        ],
    },
    {
        id: 'how-we-work',
        label: 'How we work',
        items: [
            { id: 'hw-1', label: 'How It Works', url: '/about' },
            { id: 'hw-2', label: 'Engagement Models', url: '/contact' },
        ],
    },
];

const FOOTER_DIRECTORY_CACHE_KEY = 'offshore_footer_directory_cache';

export const getCachedFooterDirectory = () => {
    try {
        const raw = localStorage.getItem(FOOTER_DIRECTORY_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (_) {}
    return DEFAULT_FOOTER_DIRECTORY;
};

export const getFooterDirectory = async () => {
    try {
        const snap = await getDoc(doc(db, 'siteSettings', 'footerDirectory'));
        if (snap.exists() && Array.isArray(snap.data()?.rows) && snap.data().rows.length > 0) {
            const rows = snap.data().rows;
            try {
                localStorage.setItem(FOOTER_DIRECTORY_CACHE_KEY, JSON.stringify(rows));
            } catch (_) {}
            return rows;
        }
    } catch (e) {
        console.warn('Could not load footer directory from Firestore:', e);
    }
    return getCachedFooterDirectory();
};

export const saveFooterDirectory = async (rows) => {
    await setDoc(
        doc(db, 'siteSettings', 'footerDirectory'),
        { rows, updatedAt: serverTimestamp() },
        { merge: true }
    );
    try {
        localStorage.setItem(FOOTER_DIRECTORY_CACHE_KEY, JSON.stringify(rows));
    } catch (_) {}
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('footerDirectoryUpdated', { detail: rows }));
    }
};
