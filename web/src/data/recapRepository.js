import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db, getFirebaseConfigError } from '../firebase';
import { withTimeout } from '../utils/withTimeout.js';
import { buildMeetupSlides, getTimestampMillis } from './recap.js';

export function getProfileParticipantNames(profile) {
  const rawNames = [
    profile?.participantNames,
    profile?.participantName,
  ];

  return rawNames
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .map((name) => (typeof name === 'string' ? name.trim() : ''))
    .filter(Boolean);
}

async function readParticipantProfile(userEmail) {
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

export async function fetchRecapSource(user) {
  const configError = getFirebaseConfigError();
  if (configError) throw new Error(configError);
  const email = user?.email?.toLowerCase();
  if (!email) throw new Error('請先登入以讀取年度回顧。');
  const [profile, snapshot] = await Promise.all([
    readParticipantProfile(email),
    withTimeout(getDocs(query(collection(db, 'meetups'), where('visibleToEmails', 'array-contains', email))), 20000,
      '讀取相聚紀錄逾時，請檢查手機網路、VPN 或內容阻擋器後重試。'),
  ]);
  const mappedNames = getProfileParticipantNames(profile);
  const currentParticipantNames = mappedNames.length ? mappedNames : [user.displayName].filter(Boolean);
  const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
    .sort((a, b) => getTimestampMillis(b) - getTimestampMillis(a));
  const companion = buildMeetupSlides(items, currentParticipantNames, profile).find((slide) => slide.id === 'top-companion');
  const companionProfile = await getCompanionProfile(companion?.label);
  return { items, options: { currentParticipantNames, profile, companionProfile } };
}
