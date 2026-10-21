import annualTotals from '../data/annualTotals.json' with { type: 'json' };
import { normalizePhoto } from './photoSources.js';

export function selectRandomPhotos(photos, limit = 24, random = Math.random) {
  const unique = [...new Map(photos.map((photo) => [photo.storagePath || photo.url || photo.id, photo])).values()];
  for (let index = unique.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [unique[index], unique[other]] = [unique[other], unique[index]];
  }
  return unique.slice(0, limit);
}

export function buildAnnualHighlights(photos, selections = [], meetups = []) {
  const titles = ['最好玩的一次相聚', '最奇特的一次相聚', '吃最貴的一餐'];
  const shuffled = selectRandomPhotos(photos, photos.length);
  const used = new Set();
  return titles.map((title, index) => {
    const selected = selections[index];
    const manual = selected?.meetupId
      ? photos.find((photo) => photo.meetupId === selected.meetupId)
      : selected?.photoId ? photos.find((photo) => [photo.id, photo.storagePath, photo.url].includes(selected.photoId)) : null;
    if (selected?.meetupId && !manual) {
      const meetup = meetups.find((item) => item.id === selected.meetupId);
      return { title: selected.title || title, photo: null, placeholder: false,
        meetupId: selected.meetupId, date: meetup?.date || '',
        description: meetup?.details || meetup?.description || '',
        caption: meetup ? '此活動尚未附上照片' : '找不到指定活動，請確認 ID 與存取權限' };
    }
    const photo = manual || shuffled.find((candidate) => !used.has(candidate));
    if (!photo) return null;
    used.add(photo);
    return { title: selected?.title || title, photo, placeholder: !manual, caption: selected?.caption || '' };
  }).filter(Boolean);
}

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


export function buildMeetupSlides(items, currentParticipantNames = [], profile = {}, year = 2026, adminName = 'admin', adminPhotoUrl = '', companionProfile = null) {
  items = items.filter((item) => new Date(item.date || getTimestampMillis(item)).getFullYear() === year);
  if (currentParticipantNames.length) items = items.filter((item) => (item.participants || [item.friend_name]).some((name) => currentParticipantNames.includes(name)));
  if (!items.length) return [];
  const ranking = profile.annualRankings?.[year];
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
  const activityPhoto = photos.find((photo) => photo.type === topType?.[0]);
  const legacy = profile.annualHighlights?.[year] || [];
  const selections = ['topFunniestMeetupId', 'topWeirdMeetupId', 'topExpensiveMeetupId'].map((key, index) => (
    typeof profile[key] === 'string' && profile[key].trim() ? { meetupId: profile[key].trim() } : legacy[index]
  ));
  const highlights = buildAnnualHighlights(photos, selections, items);
  const friendPhotos = photos.filter((photo) => photo.participants.includes(topCompanion?.[0]));
  return [
    { id: 'intro', title: '把這一年，\n再過一次。', type: 'intro', photos: photos.slice(0, 18), description: `${year} · ${items.length} 次相聚，每一次都值得收藏。` },
    topType && {
      id: 'top-type', title: '最常做的活動', type: 'stat', count: topType[1],
      label: topType[0], photo: activityPhoto, year,
      photos: selectRandomPhotos(photos.filter((photo) => photo.type === topType[0]), 12),
      share: Math.round(topType[1] / items.length * 100),
      ranking: ranking?.activities?.[topType[0]], rankingLabel: '此活動次數排名',
    },
    topCompanion && {
      id: 'top-companion', title: '最常一起玩的朋友', type: 'stat', count: topCompanion[1],
      label: companionProfile?.userName?.trim() || topCompanion[0], year,
      avatar: companionProfile?.profilePhotoUrl?.trim() ? { url: companionProfile.profilePhotoUrl.trim() } : null,
      presentation: 'avatar',
      photos: selectRandomPhotos(friendPhotos, 6),
      share: Math.round(topCompanion[1] / items.length * 100), ranking: ranking?.meetups, rankingLabel: '個人總相聚次數排名',
    },
    {
      id: 'friend-memory', title: '我們的年度回憶', type: 'photo-collage', year,
      friend: adminName, self: typeof profile.userName === 'string' && profile.userName.trim() ? profile.userName.trim() : currentParticipantNames[0] || '我', count: items.length,
      selfPhoto: typeof profile.profilePhotoUrl === 'string' && profile.profilePhotoUrl.trim() ? { url: profile.profilePhotoUrl.trim() } : null,
      adminPhoto: adminPhotoUrl ? { url: adminPhotoUrl } : null,
      activity: topType?.[0], activityCount: topType?.[1] || 0,
      companion: topCompanion?.[0], companionCount: topCompanion?.[1] || 0,
      meetingDays: new Set(items.map(getMeetingDate).filter(Boolean)).size,
      daysInYear: (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000,
      globalMeetups: ranking?.totals?.allMeetups || annualTotals[year]?.allMeetups || null,
      totalsAsOf: ranking?.totals?.allMeetups ? ranking.generatedAt?.slice(0, 10) : annualTotals[year]?.asOf,
      christmasWish: profile.christmasWish || profile.christmasWishes?.[year] || '謝謝你，讓這一年多了好多值得珍藏的回憶。',
      photos: highlights.map((highlight) => highlight.photo).filter(Boolean), highlights,
    },
    { id: 'summary', title: 'Merry Christmas', type: 'summary', year, description: '謝謝你，成為今年美好的回憶。\n明年，也要一起。' },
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
