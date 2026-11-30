import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const LOCAL_KEY = 'offshore_minds_faqs_v1';

export const DEFAULT_FAQS = [
  {
    id: 'faq-1',
    q: "What are the benefits of outsourcing tasks to Offshore Minds’s team?",
    a: "The primary advantage of outsourcing to Offshore Minds’ team is the significant cost savings, which helps reduce overheads and boost profitability. By offloading heavy tasks, businesses can clear bottlenecks and concentrate on their core competencies. Additionally, offshore teams offer access to a broader and more diverse talent pool, providing the expertise and skills that might not be available locally. This can enhance creativity and productivity, introducing fresh ideas and perspectives. Moreover, outsourcing non-core and repetitive tasks frees up resources, allowing businesses to focus on high-value activities such as networking, raising capital, and sourcing opportunities. Our goal is to support our clients in creating an efficient system that empowers their onshore team and fosters growth."
  },
  {
    id: 'faq-2',
    q: "What ways can we utilize the services of the real estate analysis?",
    a: "Offshore Minds’ Real Estate Analysis division offers a wide range of services, including underwriting, financial modeling, market research, asset management, and investment deck preparation. Our team has extensive expertise across various asset classes in the United States and has collaborated with numerous syndicators, developers, and private equity groups. By leveraging the skills and knowledge of our real estate analysts, clients can enhance their competitive edge and increase the success of their real estate ventures."
  },
  {
    id: 'faq-3',
    q: "What ways can we utilize the services of Real Estate Accounting?",
    a: "Our team can assist with property-level and entity-level bookkeeping, monthly audits, financial reporting, bank reconciliation, payroll processing, invoice handling, and more. We have experience with major accounting software such as QuickBooks, Yardi, AppFolio, Property Matrix, MRI, ResMan, etc. By leveraging our expertise, you can ensure accurate and timely financial records, minimize tax liability, and make informed decisions to enhance your bottom line."
  },
  {
    id: 'faq-4',
    q: "Do we have to hire a full-time analyst?",
    a: "We provide a dedicated full-time analyst/accountant who will be your point of contact, available from 9 AM to 5 PM in your respective time zone. However, you are not required to hire on a full-time basis with Offshore Minds. We offer flexible options, including full-time, part-time, and quarter-time arrangements, allowing you to choose the best fit for your needs and budget. Depending on the size, turnaround expectations, and complexity of your project, you can opt for a part-time or quarter-time analyst. This flexibility enables you to scale up or down as needed without the hassle of hiring and training additional staff. Regardless of the option you choose, our analysts are highly trained and committed to delivering high-quality work and meeting your expectations."
  },
  {
    id: 'faq-5',
    q: "What time zone does Offshore Minds works in?",
    a: "Offshore Minds’ team primarily operates on EST but is flexible and can work on CST, PST, or even IST if it better suits the client’s needs. Offshore Minds is committed to adjusting its schedule to align with the specific requirements and goals of its clients."
  },
  {
    id: 'faq-6',
    q: "What types of models do you utilize for analysis and underwriting? Do you have proprietary models, or can your analysts work with our existing models?",
    a: "At Offshore Minds, we utilize a variety of models for analysis and underwriting, tailored to the specific needs of each project and client. We have developed proprietary models refined over many years, designed for various asset classes and investment structures. However, we are also flexible and can work with our clients’ existing models or customize them to meet specific requirements. Our team of analysts is proficient in a range of software and modeling tools, including Argus, Excel, and others. We are dedicated to delivering high-quality work that aligns with our clients’ unique needs and specifications."
  }
];

export const getCachedFaqs = () => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {}
  return DEFAULT_FAQS;
};

export const getFaqs = async () => {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'faqs'));
    if (snap.exists()) {
      const data = snap.data();
      if (Array.isArray(data?.items)) {
        try {
          localStorage.setItem(LOCAL_KEY, JSON.stringify(data.items));
        } catch (_) {}
        return data.items;
      }
    }
  } catch (err) {
    console.warn('Could not load FAQs from Firestore, using fallback:', err?.message);
  }
  return getCachedFaqs();
};

export const saveFaqs = async (items) => {
  const cleanItems = items.map((item, idx) => ({
    id: item.id || `faq-${Date.now()}-${idx}`,
    q: (item.q || '').trim(),
    a: (item.a || '').trim(),
  }));

  await setDoc(doc(db, 'siteSettings', 'faqs'), {
    items: cleanItems,
    updatedAt: serverTimestamp(),
  });

  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(cleanItems));
  } catch (_) {}

  return cleanItems;
};
