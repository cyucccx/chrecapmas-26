import { normalizePhoto } from '../utils/photoSources.js';
import { selectRandomPhotos, buildAnnualHighlights, buildHighlightSlides } from './highlights.js';
export { selectRandomPhotos } from './highlights.js';

function getTopEntry(items) {
  return Object.entries(items).sort(([, a], [, b]) => b - a)[0];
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
      meetupId: item.id,
      description: typeof item.details === 'string' && item.details.trim() ? item.details.trim() : typeof item.description === 'string' ? item.description.trim() : '',
      type: item.type,
      participants,
    }))
    .filter(Boolean);
}


export function buildMeetupSlides(items, currentParticipantNames = [], profile = {}, year = 2026, adminName = 'admin', adminPhotoUrl = '', companionProfile = null, participantDisplayNames = {}) {
  items = items.filter((item) => new Date(item.date || getTimestampMillis(item)).getFullYear() === year);
  if (currentParticipantNames.length) items = items.filter((item) => (item.participants || [item.friend_name]).some((name) => currentParticipantNames.includes(name)));
  if (!items.length) return [];
  const displayNames = { ...participantDisplayNames };
  if (profile.userName?.trim()) currentParticipantNames.forEach((name) => { displayNames[name] = profile.userName.trim(); });
  const ranking = profile.annualRankings?.[year];
  const companionDays = {};
  const activityDays = {};
  const currentParticipantSet = new Set(currentParticipantNames);
  const photos = [];
  const memoryEvents = [];

  items.forEach((item) => {
    const day = getMeetingDate(item);
    const participants = item.participants || (item.friend_name ? [item.friend_name] : []);
    participants.forEach((name) => {
      if (!currentParticipantSet.has(name)) {
        if (day) (companionDays[name] ||= new Set()).add(day);
      }
    });

    if (item.type) {
      if (day) (activityDays[item.type] ||= new Set()).add(day);
    }

    const eventPhotos = getMeetupPhotos(item, participants);
    photos.push(...eventPhotos);
    if (eventPhotos.length) memoryEvents.push({
      id: item.id,
      date: getMeetingDate(item) || '',
      activity: typeof item.type === 'string' ? item.type : '',
      description: eventPhotos[0].description,
      photos: eventPhotos,
    });
  });

  memoryEvents.sort((a, b) => b.date.localeCompare(a.date));

  const topCompanion = getTopEntry(Object.fromEntries(Object.entries(companionDays).map(([name, days]) => [name, days.size])));
  const topType = getTopEntry(Object.fromEntries(Object.entries(activityDays).map(([name, days]) => [name, days.size])));
  const highlights = buildAnnualHighlights(photos, profile, year, items);
  const friendPhotos = photos.filter((photo) => photo.participants.includes(topCompanion?.[0]));
  const meetingCount = new Set(items.map(getMeetingDate).filter(Boolean)).size;
  const annualMeetingStats = {
    count: meetingCount,
    daysInYear: (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000,
    meetingRank: ranking?.basis === 'distinct-days' && ranking?.population === 'all-participants' && ranking.count === meetingCount ? ranking.meetups : null,
  };
  return [
    { id: 'intro', title: `My ${year}\nwith You`, type: 'intro', photos: photos.slice(0, 18), description: `屬於你和我的 ${year} Christmas Recap` },
    {
      id: 'meeting-overview', type: 'meeting-overview', title: '這一年，我們見了⋯⋯', year,
      ...annualMeetingStats,
      photos: [...new Map(photos.map((photo) => [photo.storagePath || photo.url || photo.id, photo])).values()],
      deferPhotos: true,
    },
    topType && {
      id: 'top-type', title: '我們最常一起⋯⋯', type: 'stat', count: topType[1],
      label: topType[0], year,
      photos: selectRandomPhotos(photos.filter((photo) => photo.type === topType[0]), 12),
      share: Math.round(topType[1] / annualMeetingStats.count * 100),
    },
    topCompanion && {
      id: 'top-companion', title: '最常一起出現⋯⋯', type: 'stat', count: topCompanion[1],
      label: companionProfile?.userName?.trim() || topCompanion[0], year,
      avatar: companionProfile?.profilePhotoUrl?.trim() ? { url: companionProfile.profilePhotoUrl.trim() } : null,
      presentation: 'avatar',
      photos: selectRandomPhotos(friendPhotos, 6),
      share: Math.round(topCompanion[1] / annualMeetingStats.count * 100),
    },
    ...buildHighlightSlides(highlights, { items, meetingCount, year, displayNames }),
    {
      id: 'friend-memory', title: '我們的年度回憶', type: 'photo-collage', year,
      friend: adminName, self: typeof profile.userName === 'string' && profile.userName.trim() ? profile.userName.trim() : currentParticipantNames[0] || '我',
      selfPhoto: typeof profile.profilePhotoUrl === 'string' && profile.profilePhotoUrl.trim() ? { url: profile.profilePhotoUrl.trim() } : null,
      adminPhoto: adminPhotoUrl ? { url: adminPhotoUrl } : null,
      activity: topType?.[0], activityCount: topType?.[1] || 0,
      companion: companionProfile?.userName?.trim() || topCompanion?.[0], companionCount: topCompanion?.[1] || 0,
      companionPhoto: topCompanion && companionProfile?.profilePhotoUrl?.trim() ? { url: companionProfile.profilePhotoUrl.trim() } : null,
      ...annualMeetingStats,
      christmasWish: profile.christmasWish || profile.christmasWishes?.[year] || (meetingCount < 3 ? '今年見面的機會不多，下次見面再約啊！' : '謝謝你，讓這一年多了好多值得珍藏的回憶。'),
      photos: highlights.map((highlight) => highlight.photo).filter(Boolean), highlights,
    },
    // 使用新字型的獨立文字；清空 customFontText 即可隱藏。
    { id: 'summary', title: 'Merry Christmas', type: 'summary', year, memoryEvents, customFontText: 'ABC', description: '認真的計算了一整年與大家見面的時間和機會，\n發現每一次和朋友們相見的機會只會越來越少，\n謝謝大家在這一年裡豐富了我的2026，\n希望我們的2027見面次數可以打破2026！(立flag)謝謝大家陪我玩今年的聖誕RECAP，\n特意做了一頁非常適合發限動，\n希望大家喜歡的話可以發出來標註我嘿嘿嘿\n大家啊聖誕快樂哦！' },
  ].filter(Boolean);
}


export function getTimestampMillis(item) {
  if (item.timestamp?.toMillis) return item.timestamp.toMillis();
  if (item.timestamp?.seconds) return item.timestamp.seconds * 1000;
  if (item.created_at) return new Date(item.created_at).getTime();
  if (item.date) return new Date(item.date).getTime();
  return 0;
}


export function getMeetingDate(item) {
  if (typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
    const date = new Date(`${item.date}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === item.date ? item.date : null;
  }
  const millis = getTimestampMillis(item);
  if (!millis) return null;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(millis));
}
