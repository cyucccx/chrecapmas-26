import { useState, useEffect, useMemo } from 'react';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db, getFirebaseConfigError } from '../firebase';
import { withTimeout } from '../utils/withTimeout.js';
import { buildMeetupSlides, getTimestampMillis } from '../utils/recapData.js';

function isPlaceholderConfig() {
  return getFirebaseConfigError();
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

async function getCurrentParticipantNames(userEmail) {
  if (!userEmail) return {};

  try {
    const profileSnapshot = await withTimeout(getDoc(doc(db, 'participantProfiles', userEmail)), 20000, '讀取帳號資料逾時，請檢查手機網路後重試。');
    return profileSnapshot.exists()
      ? profileSnapshot.data()
      : {};
  } catch (err) {
    if (err.code === 'recap/timeout') throw err;
    console.warn('Unable to read participant profile. Continuing without self-name filtering.', err);
    return {};
  }
}

async function getCompanionProfile(name) {
  if (!name) return null;
  // Query by meetup identity, never by the editable display name.
  const profiles = collection(db, 'participantProfiles');
  try {
    const snapshots = await withTimeout(Promise.allSettled([
      getDocs(query(profiles, where('participantName', 'array-contains', name))),
      getDocs(query(profiles, where('participantName', '==', name))),
      getDocs(query(profiles, where('participantNames', 'array-contains', name))),
    ]), 10000, '讀取朋友頭像逾時');
    const matches = new Map(snapshots.filter((result) => result.status === 'fulfilled')
      .flatMap((result) => result.value.docs.map((item) => [item.id, item.data()])));
    if (matches.size !== 1) return null;
    const profile = [...matches.values()][0];
    return { userName: profile.userName, profilePhotoUrl: profile.profilePhotoUrl };
  } catch (error) {
    console.warn('Unable to read companion avatar. Using initials.', error);
    return null;
  }
}

function normalizeSlides(collectionName, docs, options = {}) {
  if (collectionName === 'meetups') {
    return buildMeetupSlides(docs, options.currentParticipantNames, options.profile, 2026, import.meta.env.VITE_RECAP_ADMIN_NAME || 'admin', import.meta.env.VITE_RECAP_ADMIN_PHOTO_URL || '', options.companionProfile);
  }

  return docs.map((doc, index) => ({
    id: doc.id || String(index),
    type: doc.type || 'default',
    ...doc,
  }));
}

function dedupeById(items) {
  return Array.from(
    new Map(items.map((item) => [item.id, item])).values(),
  );
}

export function useRecapData(collectionName = 'meetups', options = {}) {
  const { enabled = true, user = null } = options;
  const [source, setSource] = useState(null);
  const data = useMemo(() => source ? normalizeSlides(collectionName, source.items, source.options) : [], [collectionName, source]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt((value) => value + 1);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        if (!enabled) {
          setSource(null);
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
        const [profile, meetupSnapshot] = await Promise.all([
          collectionName === 'meetups' ? getCurrentParticipantNames(userEmail) : Promise.resolve({}),
          withTimeout(getDocs(collectionName === 'meetups' && userEmail
            ? query(collectionRef, where('visibleToEmails', 'array-contains', userEmail))
            : collectionRef), 20000, '讀取相聚紀錄逾時，請檢查手機網路、VPN 或內容阻擋器後重試。'),
        ]);
        const mappedNames = getProfileParticipantNames(profile);
        const currentParticipantNames = mappedNames.length ? mappedNames : [user?.displayName].filter(Boolean);
        const snapshots = [meetupSnapshot];
        const items = dedupeById(snapshots.flatMap((snapshot) => (
          snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))
        )))
          .sort((a, b) => getTimestampMillis(b) - getTimestampMillis(a));

        const topCompanion = collectionName === 'meetups'
          ? buildMeetupSlides(items, currentParticipantNames, profile).find((slide) => slide.id === 'top-companion')
          : null;
        const companionProfile = await getCompanionProfile(topCompanion?.label);
        if (!cancelled) {
          setSource({ items, options: { currentParticipantNames, profile, companionProfile } });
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
  }, [collectionName, enabled, user, attempt]);

  return { data, loading, error, retry };
}
