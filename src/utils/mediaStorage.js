import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth } from '../firebase';

const MEDIA_COLLECTION = 'media';

/**
 * Save uploaded Cloudinary image or GIF metadata to Firestore `media` collection.
 */
export const saveMediaMetadata = async (mediaData) => {
  if (!auth.currentUser) {
    throw new Error('Authentication required to save media.');
  }

  const payload = {
    publicId: mediaData.publicId || '',
    secureUrl: mediaData.secureUrl,
    fileName: mediaData.fileName || 'untitled',
    mediaType: mediaData.mediaType === 'gif' ? 'gif' : 'image',
    format: mediaData.format || '',
    fileSize: Number(mediaData.fileSize) || 0,
    width: mediaData.width || null,
    height: mediaData.height || null,
    uploadedBy: auth.currentUser.uid,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, MEDIA_COLLECTION), payload);
  return {
    id: docRef.id,
    ...payload,
    createdAt: new Date(),
  };
};

/**
 * Fetch paginated media items from Firestore `media` collection.
 */
export const fetchMediaLibrary = async ({
  mediaType = 'all',
  pageSize = 18,
  lastDoc = null,
} = {}) => {
  try {
    const constraints = [];

    if (mediaType === 'image' || mediaType === 'gif') {
      constraints.push(where('mediaType', '==', mediaType));
    }

    constraints.push(orderBy('createdAt', 'desc'));

    if (lastDoc) {
      constraints.push(startAfter(lastDoc));
    }

    constraints.push(limit(pageSize));

    const q = query(collection(db, MEDIA_COLLECTION), ...constraints);
    const snapshot = await getDocs(q);

    const items = snapshot.docs.map((d) => ({
      id: d.id,
      ...d.data(),
    }));

    const newLastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
    const hasMore = snapshot.docs.length === pageSize;

    return { items, lastDoc: newLastDoc, hasMore };
  } catch (err) {
    // Fallback if Firestore composite index for (mediaType, createdAt) is not yet created
    if (err?.code === 'failed-precondition' && (mediaType === 'image' || mediaType === 'gif')) {
      const q = query(
        collection(db, MEDIA_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snapshot = await getDocs(q);
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((item) => item.mediaType === mediaType);
      return { items, lastDoc: null, hasMore: false };
    }
    throw err;
  }
};

/**
 * Delete a media metadata record from Firestore.
 * Note: Cloudinary API secrets remain server-side; client removes the Firestore library reference.
 */
export const deleteMediaMetadata = async (mediaId) => {
  if (!auth.currentUser) {
    throw new Error('Authentication required to delete media.');
  }
  if (!mediaId) {
    throw new Error('Invalid media ID.');
  }
  await deleteDoc(doc(db, MEDIA_COLLECTION, mediaId));
};

/**
 * Format bytes into human-readable file size.
 */
export const formatFileSize = (bytes = 0) => {
  if (!bytes || bytes <= 0) return ', ';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};
