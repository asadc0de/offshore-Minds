import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { blogCategories as defaultBlogList } from '../data/blogs';
import { caseStudyCategories as defaultStudyList } from '../data/caseStudies';

const LOCAL_KEY = 'offshore_minds_categories_v1';

export const DEFAULT_BLOG_CATEGORIES = defaultBlogList.filter((c) => c !== 'All');
export const DEFAULT_CASE_STUDY_CATEGORIES = defaultStudyList.filter((c) => c !== 'All');

const cleanList = (arr, fallback) => {
  if (!Array.isArray(arr) || arr.length === 0) return fallback;
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const trimmed = typeof item === 'string' ? item.trim() : '';
    if (trimmed && trimmed.toLowerCase() !== 'all' && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      out.push(trimmed);
    }
  }
  return out.length > 0 ? out : fallback;
};

export const getCachedCategories = () => {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        blogCategories: cleanList(parsed?.blogCategories, DEFAULT_BLOG_CATEGORIES),
        caseStudyCategories: cleanList(parsed?.caseStudyCategories, DEFAULT_CASE_STUDY_CATEGORIES),
      };
    }
  } catch (_) {}
  return {
    blogCategories: DEFAULT_BLOG_CATEGORIES,
    caseStudyCategories: DEFAULT_CASE_STUDY_CATEGORIES,
  };
};

export const getCategories = async () => {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'categories'));
    if (snap.exists()) {
      const data = snap.data();
      const result = {
        blogCategories: cleanList(data?.blogCategories, DEFAULT_BLOG_CATEGORIES),
        caseStudyCategories: cleanList(data?.caseStudyCategories, DEFAULT_CASE_STUDY_CATEGORIES),
      };
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(result));
      } catch (_) {}
      return result;
    }
  } catch (err) {
    console.warn('Could not load categories from Firestore, using fallback:', err?.message);
  }
  return getCachedCategories();
};

export const saveCategories = async ({ blogCategories, caseStudyCategories }) => {
  const payload = {
    blogCategories: cleanList(blogCategories, DEFAULT_BLOG_CATEGORIES),
    caseStudyCategories: cleanList(caseStudyCategories, DEFAULT_CASE_STUDY_CATEGORIES),
  };

  await setDoc(doc(db, 'siteSettings', 'categories'), {
    ...payload,
    updatedAt: serverTimestamp(),
  });

  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(payload));
  } catch (_) {}

  return payload;
};
