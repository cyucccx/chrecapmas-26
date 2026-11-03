export function selectRandomPhotos(photos, limit = 24, random = Math.random) {
  const unique = [...new Map(photos.map((photo) => [photo.storagePath || photo.url || photo.id, photo])).values()];
  for (let index = unique.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [unique[index], unique[other]] = [unique[other], unique[index]];
  }
  return unique.slice(0, limit);
}

export function buildAnnualHighlights(photos, profile, year, meetups) {
  const legacy = profile.annualHighlights?.[year] || [];
  const fancyId = typeof profile.topFancyMeetupId === 'string' && profile.topFancyMeetupId.trim() ? profile.topFancyMeetupId : profile.topExpensiveMeetupId;
  const ids = [profile.topFunniestMeetupId, profile.topWeirdMeetupId, fancyId];
  const selections = ids.map((id, index) => typeof id === 'string' && id.trim() ? { meetupId: id.trim() } : legacy[index]);
  const titles = ['Most Fun', 'Most Weird', 'Most Fancy'];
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
    if (!photo) return { title: selected?.title || title, photo: null, placeholder: true, caption: '呃呃呃為啥沒照片' };
    used.add(photo);
    return { title: selected?.title || title, photo, placeholder: !manual, caption: selected?.caption || '' };
  });
}

export function buildHighlightSlides(highlights, { items, meetingCount, year, displayNames }) {
  const slides = [];
  const ids = ['highlight-fun', 'highlight-weird', 'highlight-fancy'];
  highlights.forEach((highlight, index) => {
    const selectedEventExists = highlight.photo || items.some((item) => item.id === highlight.meetupId);
    if (meetingCount < 3 && (highlight.placeholder || !selectedEventExists)) return;
    const participants = highlight.photo?.participants || [];
    slides.push({
      id: ids[index], type: 'highlight', year,
      title: highlight.title, photo: highlight.photo,
      meetupId: highlight.photo?.meetupId || highlight.meetupId || null,
      date: highlight.photo?.date || highlight.date || '',
      description: highlight.photo?.description || highlight.description || '',
      activity: highlight.photo?.type || '', participants,
      participantDisplayNames: participants.map((name) => displayNames[name]?.trim() || name),
      caption: highlight.caption || '', placeholder: highlight.placeholder,
    });
  });
  return slides;
}
