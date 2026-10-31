import { normalizePhoto } from '../utils/photoSources.js';

export function selectRandomPhotos(photos, limit = 24, random = Math.random) {
  const unique = [...new Map(photos.map((photo) => [photo.storagePath || photo.url || photo.id, photo])).values()];
  for (let index = unique.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [unique[index], unique[other]] = [unique[other], unique[index]];
  }
  return unique.slice(0, limit);
}

function buildAnnualHighlights(photos, selections = [], meetups = []) {
  const titles = ['Most Fun', 'Most Unusual', 'Most Fancy'];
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
    if (!photo) return { title: selected?.title || title, photo: null, placeholder: true, caption: '下次見面再約啊，記得一起拍張照！' };
    used.add(photo);
    return { title: selected?.title || title, photo, placeholder: !manual, caption: selected?.caption || '' };
  });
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
  const companionDays = {};
  const activityDays = {};
  const currentParticipantSet = new Set(currentParticipantNames);
  const photos = [];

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

    photos.push(...getMeetupPhotos(item, participants));
  });

  const topCompanion = getTopEntry(Object.fromEntries(Object.entries(companionDays).map(([name, days]) => [name, days.size])));
  const topType = getTopEntry(Object.fromEntries(Object.entries(activityDays).map(([name, days]) => [name, days.size])));
  const legacy = profile.annualHighlights?.[year] || [];
  const highlightIds = [profile.topFunniestMeetupId, profile.topWeirdMeetupId, (typeof profile.topFancyMeetupId === 'string' && profile.topFancyMeetupId.trim() ? profile.topFancyMeetupId : profile.topExpensiveMeetupId)];
  const selections = highlightIds.map((id, index) => typeof id === 'string' && id.trim() ? { meetupId: id.trim() } : legacy[index]);
  const highlights = buildAnnualHighlights(photos, selections, items);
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
    ...(meetingCount < 3 ? [] : highlights).map((highlight, index) => ({
      id: ['highlight-fun', 'highlight-unusual', 'highlight-fancy'][index],
      type: 'highlight', year, title: highlight.title, photo: highlight.photo,
      meetupId: highlight.photo?.meetupId || highlight.meetupId || null,
      date: highlight.photo?.date || highlight.date || '',
      description: highlight.photo?.description || highlight.description || '',
      activity: highlight.photo?.type || '', participants: highlight.photo?.participants || [],
      caption: highlight.caption || '', placeholder: highlight.placeholder,
    })),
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
