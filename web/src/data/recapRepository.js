import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { db, getFirebaseConfigError } from '../firebase';
import { withTimeout } from '../utils/withTimeout.js';
import { resolveProfileLookups } from './profileLookup.js';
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

  const results = await withTimeout(Promise.allSettled([
    getDocs(query(collection(db, 'participantProfiles'), where('emails', 'array-contains', userEmail))),
    getDocs(query(collection(db, 'participantProfiles'), where('email', '==', userEmail))),
    getDoc(doc(db, 'participantProfiles', userEmail)),
  ]), 20000, '讀取帳號資料逾時，請稍後重試。');
  return resolveProfileLookups(results);
}

async function getPublicParticipantProfile(name) {
  if (!name) return null;
  try {
    const snapshot = await withTimeout(getDoc(doc(db, 'participantAvatars', name)), 10000, '讀取朋友頭像逾時');
    return snapshot.exists() ? snapshot.data() : null;
  } catch (error) {
    console.warn('Unable to read companion avatar. Check participantAvatars sync and read rules.', error);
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
  const currentParticipantNames = getProfileParticipantNames(profile);
  if (!currentParticipantNames.length) throw new Error('個人資料缺少 participantName，請補上活動內使用的名稱。');
  const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
    .sort((a, b) => getTimestampMillis(b) - getTimestampMillis(a));
  const slides = buildMeetupSlides(items, currentParticipantNames, profile);
  if (items.length && !slides.length) throw new Error('已讀取活動，但沒有符合 participantName 的 2026 年紀錄。請檢查名稱別名與活動年份。');
  const companion = slides.find((slide) => slide.id === 'top-companion');
  const names = [...new Set([
    ...slides.filter((slide) => slide.type === 'highlight').flatMap((slide) => slide.participants || []),
    companion?.label,
  ].filter(Boolean))];
  const publicProfiles = new Map(await Promise.all(names.map(async (name) => [name, await getPublicParticipantProfile(name)])));
  const participantDisplayNames = Object.fromEntries([...publicProfiles].filter(([, value]) => value?.userName?.trim()).map(([name, value]) => [name, value.userName.trim()]));
  const companionProfile = publicProfiles.get(companion?.label) || null;
  return { items, options: { currentParticipantNames, profile, companionProfile, participantDisplayNames } };
}
