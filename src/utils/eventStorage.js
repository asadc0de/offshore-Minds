import {
  collection,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import { sanitizeData } from './pageStorage';

const LOCAL_EVENTS_KEY = 'om_cms_site_events';
const EVENTS_COLLECTION = 'events';

export const getLocalEvents = () => {
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const setLocalEvents = (events) => {
  try {
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(events));
  } catch (e) {
    console.error('Error saving local events:', e);
  }
};

/**
 * Determine whether a site-wide event/offer/holiday is currently active.
 */
export const isEventCurrentlyActive = (ev, nowMs = Date.now()) => {
  if (!ev || ev.isActive === false) return false;

  const startMs = ev.startDate ? new Date(ev.startDate).getTime() : null;
  const endMs = ev.endDate ? new Date(ev.endDate).getTime() : null;

  if (startMs && !Number.isNaN(startMs) && nowMs < startMs) return false;
  if (endMs && !Number.isNaN(endMs) && nowMs >= endMs) return false;

  return true;
};

/**
 * Fetch all site-wide events from Firestore (with localStorage fallback).
 */
export const getAllEvents = async () => {
  const localList = getLocalEvents();
  let firestoreList = [];

  try {
    const q = query(collection(db, EVENTS_COLLECTION), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    firestoreList = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      isCloudSynced: true,
    }));
  } catch {
    try {
      const snap = await getDocs(collection(db, EVENTS_COLLECTION));
      firestoreList = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        isCloudSynced: true,
      }));
    } catch {
      // Fall back to localStorage silently
    }
  }

  const mergedMap = new Map();
  localList.forEach((ev) => mergedMap.set(ev.id, ev));
  firestoreList.forEach((ev) => mergedMap.set(ev.id, { ...ev, isCloudSynced: true }));

  const merged = Array.from(mergedMap.values());
  setLocalEvents(merged);
  return merged;
};

/**
 * Create or update a site-wide event.
 */
export const saveEvent = async (eventData, existingId = null) => {
  const sanitized = sanitizeData({
    ...eventData,
    updatedAt: new Date().toISOString(),
  });

  let savedEvent = null;

  try {
    if (existingId && !existingId.startsWith('local-')) {
      await updateDoc(doc(db, EVENTS_COLLECTION, existingId), {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
      savedEvent = { id: existingId, ...sanitized, isCloudSynced: true };
    } else {
      const docRef = await addDoc(collection(db, EVENTS_COLLECTION), {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      savedEvent = { id: docRef.id, ...sanitized, isCloudSynced: true };
    }
  } catch (err) {
    console.warn('Firestore event write failed, using local fallback:', err);
    const localId = existingId || `local-${Date.now()}`;
    savedEvent = {
      id: localId,
      ...sanitized,
      createdAt: sanitized.createdAt || new Date().toISOString(),
      isCloudSynced: false,
    };
  }

  const currentList = getLocalEvents();
  const idx = currentList.findIndex((e) => e.id === savedEvent.id);
  const updatedList =
    idx !== -1
      ? currentList.map((e, i) => (i === idx ? savedEvent : e))
      : [savedEvent, ...currentList];

  setLocalEvents(updatedList);
  try {
    sessionStorage.removeItem(`om_promo_seen_${savedEvent.id}`);
  } catch {}
  window.dispatchEvent(new Event('om-events-updated'));
  return savedEvent;
};

/**
 * Delete a site-wide event.
 */
export const deleteEvent = async (eventId) => {
  try {
    if (eventId && !eventId.startsWith('local-')) {
      await deleteDoc(doc(db, EVENTS_COLLECTION, eventId));
    }
  } catch (err) {
    console.warn('Firestore event delete failed:', err);
  }

  const filtered = getLocalEvents().filter((e) => e.id !== eventId);
  setLocalEvents(filtered);
  window.dispatchEvent(new Event('om-events-updated'));
};
