import { useState, useEffect } from 'react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db, getFirebaseConfigError } from '../firebase';

function isPlaceholderConfig() {
  return getFirebaseConfigError();
}

function getTopEntry(items) {
  return Object.entries(items).sort(([, a], [, b]) => b - a)[0];
}

function getProfileParticipantNames(profile) {
  const rawNames = [
    profile?.participantNames,
    profile?.participantName,
  ];

  return rawNames
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .map((name) => (typeof name === 'string' ? name.trim() : ''))
    .filter(Boolean);
}

function getBucketFromDownloadUrl(url) {
  const match = String(url || '').match(/\/b\/([^/]+)\/o\//);
  return match ? decodeURIComponent(match[1]) : '';
}

function getPhotoFallbackUrls(photo, primaryUrl, bucket) {
  if (!photo?.storagePath || !bucket) return [];

  const encodedPath = encodeURIComponent(photo.storagePath);
  return [
    `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodedPath}?alt=media`,
    `https://storage.googleapis.com/${bucket}/${photo.storagePath}`,
  ].filter((url) => url !== primaryUrl);
}

function normalizePhoto(photo, fallback = {}) {
  const url = photo?.downloadUrl || photo?.url || photo?.photoUrl || photo?.imageUrl;
  const bucket = photo?.bucket || getBucketFromDownloadUrl(url);

  if (!url && !photo?.storagePath) return null;

  return {
    id: photo.id || fallback.id,
    url,
    downloadUrl: photo?.downloadUrl,
    bucket,
    storagePath: photo.storagePath,
    fallbackUrls: getPhotoFallbackUrls(photo, url, bucket),
    date: fallback.date,
    type: fallback.type,
    participants: fallback.participants || [],
  };
}

function getMeetupPhotos(item, participants) {
  const rawPhotos = [
    ...(Array.isArray(item.photos) ? item.photos : []),
    ...(Array.isArray(item.photoUrls) ? item.photoUrls.map((url) => ({ url })) : []),
    ...(Array.isArray(item.imageUrls) ? item.imageUrls.map((url) => ({ url })) : []),
  ];

  return rawPhotos
    .map((photo, index) => normalizePhoto(photo, {
      id: `${item.id}-photo-${index}`,
      date: item.date,
      type: item.type,
      participants,
    }))
    .filter(Boolean);
}

async function getCurrentParticipantNames(userEmail) {
  if (!userEmail) return [];

  try {
    const profileSnapshot = await getDoc(doc(db, 'participantProfiles', userEmail));
    return profileSnapshot.exists()
      ? getProfileParticipantNames(profileSnapshot.data())
      : [];
  } catch (err) {
    console.warn('Unable to read participant profile. Continuing without self-name filtering.', err);
    return [];
  }
}

function buildMeetupSlides(items, currentParticipantNames = []) {
  const companionCounts = {};
  const typeCounts = {};
  const currentParticipantSet = new Set(currentParticipantNames);
  const photos = [];

  items.forEach((item) => {
    const participants = item.participants || (item.friend_name ? [item.friend_name] : []);
    participants.forEach((name) => {
      if (!currentParticipantSet.has(name)) {
        companionCounts[name] = (companionCounts[name] || 0) + 1;
      }
    });

    if (item.type) {
      typeCounts[item.type] = (typeCounts[item.type] || 0) + 1;
    }

    photos.push(...getMeetupPhotos(item, participants));
  });

  const topCompanion = getTopEntry(companionCounts);
  const topType = getTopEntry(typeCounts);
  const latestWithDetails = items.find((item) => item.details);

  return [
    {
      id: 'intro',
      title: 'Your Meetup Recap',
      type: 'intro',
      description: `你已經記錄了 ${items.length} 次相聚。`,
    },
    topCompanion && {
      id: 'top-companion',
      title: '最常一起出去的朋友',
      type: 'stat',
      count: topCompanion[1],
      label: topCompanion[0],
    },
    topType && {
      id: 'top-type',
      title: '最常出現的活動',
      type: 'stat',
      count: topType[1],
      label: topType[0],
    },
    latestWithDetails && {
      id: 'latest-detail',
      title: latestWithDetails.type || '最近一次紀錄',
      type: 'detail',
      description: latestWithDetails.details,
      label: (latestWithDetails.participants || []).join(', '),
    },
    photos.length > 0 && {
      id: 'photo-collage',
      title: 'Your Photo Wall',
      type: 'photo-collage',
      description: `${photos.length} 張照片，拼成這段時間的回憶。`,
      photos: photos.slice(0, 9),
    },
    {
      id: 'summary',
      title: 'See you next time',
      type: 'summary',
    },
  ].filter(Boolean);
}

function normalizeSlides(collectionName, docs, options = {}) {
  if (collectionName === 'meetups') {
    return buildMeetupSlides(docs, options.currentParticipantNames);
  }

  return docs.map((doc, index) => ({
    id: doc.id || String(index),
    type: doc.type || 'default',
    ...doc,
  }));
}

function getTimestampMillis(item) {
  if (item.timestamp?.toMillis) return item.timestamp.toMillis();
  if (item.timestamp?.seconds) return item.timestamp.seconds * 1000;
  if (item.created_at) return new Date(item.created_at).getTime();
  if (item.date) return new Date(item.date).getTime();
  return 0;
}

function dedupeById(items) {
  return Array.from(
    new Map(items.map((item) => [item.id, item])).values(),
  );
}

export function useRecapData(collectionName = 'meetups', options = {}) {
  const { enabled = true, user = null } = options;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        if (!enabled) {
          setData([]);
          setError(null);
          setLoading(false);
          return;
        }

        setLoading(true);
        setError(null);

        const configError = isPlaceholderConfig();

        if (configError) {
          throw new Error(configError);
        }

        const collectionRef = collection(db, collectionName);
        const userEmail = user?.email?.toLowerCase();
        const currentParticipantNames = collectionName === 'meetups'
          ? await getCurrentParticipantNames(userEmail)
          : [];
        const snapshots = collectionName === 'meetups' && userEmail
          ? [await getDocs(query(collectionRef, where('visibleToEmails', 'array-contains', userEmail)))]
          : [await getDocs(collectionRef)];
        const items = dedupeById(snapshots.flatMap((snapshot) => (
          snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        )))
          .sort((a, b) => getTimestampMillis(b) - getTimestampMillis(a));

        if (!cancelled) {
          setData(normalizeSlides(collectionName, items, { currentParticipantNames }));
          setLoading(false);
        }
      } catch (err) {
        console.error('Error fetching documents: ', err);

        if (!cancelled) {
          const message = err.code === 'permission-denied'
            ? 'Firebase login succeeded, but Firestore rules denied reading your meetups. Publish the matching rules and run sync:visibility so meetups have visibleToEmails.'
            : err.message || 'Failed to load data.';

          setError(message);
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [collectionName, enabled, user]);

  return { data, loading, error };
}
