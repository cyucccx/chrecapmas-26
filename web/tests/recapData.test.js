import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMeetupSlides } from '../src/utils/recapData.js';
const items = [
  { id: 'a', date: '2026-10-01', participants: ['cosine', 'Alice'], type: '晚餐', photos: ['https://example.com/a.jpg'] },
  { id: 'b', date: '2026-10-02', participants: ['cosine', 'Alice'], type: '晚餐' },
  { id: 'c', date: '2026-10-03', participants: ['cosine', 'Bob'], type: '咖啡' },
  { id: 'd', date: '2026-10-04', participants: ['Other'], type: '午餐' },
  { id: 'e', date: '2025-10-04', participants: ['cosine'], type: '午餐' },
];
test('memory pairs signed-in participant with fixed admin, not most frequent companion', () => {
  const slides = buildMeetupSlides(items, ['cosine']);
  const top = slides.find((slide) => slide.id === 'top-companion');
  const summary = slides.find((slide) => slide.id === 'friend-memory');
  const detail = slides.find((slide) => slide.id === 'friend-memory');
  assert.equal(top.label, 'Alice');
  assert.equal(summary.self, 'cosine');
  assert.equal(summary.friend, 'admin');
  assert.equal(summary.count, 3);
  assert.equal(summary.activity, '晚餐');
  
  assert.equal(summary.photos.length, 1);
  assert.equal(detail.friend, 'admin');
  assert.equal(detail.count, 3);
});
test('another Firebase profile produces its own personal recap', () => {
  const summary = buildMeetupSlides(items, ['Bob'], {}, 2026, 'Admin Name').find((slide) => slide.id === 'friend-memory');
  assert.equal(summary.self, 'Bob');
  assert.equal(summary.friend, 'Admin Name');
  assert.equal(summary.count, 1);
  assert.equal(summary.activity, '咖啡');
});
test('single participant meetup still has admin memory and summary', () => {
  const slides = buildMeetupSlides([{date:'2026-01-01',participants:['cosine']}], ['cosine']);
  assert.ok(slides.find((slide) => slide.id === 'friend-memory'));
  assert.equal(slides.find((slide) => slide.id === 'friend-memory').friend, 'admin');
});

test('opening has personal photos and only one final combined recap', () => {
  const slides = buildMeetupSlides(items, ['cosine']);
  assert.equal(slides[0].photos.length, 1);
  assert.equal(slides.at(-1).id, 'summary');
  assert.equal(slides.at(-1).title, 'Merry Christmas');
  assert.equal(slides.filter((slide) => slide.type === 'photo-collage').length, 1);
  assert.equal(slides.length, 5);
});

test('photo wall samples the full collection without duplicates', async () => {
  const { selectRandomPhotos } = await import('../src/utils/recapData.js');
  const photos = Array.from({ length: 30 }, (_, index) => ({ id: String(index), url: `https://example.com/${index}.jpg` }));
  const snapshot = photos.map((photo) => photo.id);
  const selected = selectRandomPhotos([...photos, photos[0]], 24, () => 0);
  assert.equal(selected.length, 24);
  assert.equal(new Set(selected.map((photo) => photo.url)).size, 24);
  assert.deepEqual(photos.map((photo) => photo.id), snapshot);
  const slides = buildMeetupSlides([{ id: 'many', date: '2026-02-01', participants: ['cosine'], photos }], ['cosine']);
  const wall = slides.find((slide) => slide.type === 'photo-collage');
  assert.equal(wall.photos.length, 3);
  assert.ok(selected.some((photo) => Number(photo.id) >= 24));
  assert.deepEqual(selectRandomPhotos(photos.slice(0, 2)).map((photo) => photo.id).sort(), ['0', '1']);
});

test('combined annual page counts distinct dates, uses full year and global denominator', () => {
  const records = [
    { date: '2024-01-01', participants: ['cosine'], type: '晚餐' },
    { date: '2024-01-01', participants: ['cosine'], type: '晚餐' },
    { date: '2024-01-02', participants: ['cosine'], type: '午餐' },
  ];
  const profile = { annualRankings: { 2024: { totals: { allMeetups: 10 }, generatedAt: '2024-12-31T00:00:00Z' } } };
  const slides = buildMeetupSlides(records, ['cosine'], profile, 2024);
  const combined = slides.find((slide) => slide.type === 'photo-collage');
  assert.equal(slides.filter((slide) => slide.type === 'photo-collage').length, 1);
  assert.equal(slides.some((slide) => slide.type === 'detail'), false);
  assert.equal(combined.count, 3);
  assert.equal(combined.meetingDays, 2);
  assert.equal(combined.daysInYear, 366);
  assert.equal(combined.globalMeetups, 10);
  assert.equal(combined.count / combined.globalMeetups * 100, 30);
  assert.equal(combined.activityCount, 2);
});

test('renderer rejects legacy photo-only data instead of drawing undefined or NaN', async () => {
  const { validateAnnualRecap, drawPhotoCollageSlide } = await import('../src/utils/drawPhotoCollage.js');
  const legacy = { id: 'photo-collage', photos: [] };
  assert.throws(() => validateAnnualRecap(legacy), /重新整理/);
  await assert.rejects(drawPhotoCollageSlide(null, 440, 956, legacy), /重新整理/);
  const current = buildMeetupSlides(items, ['cosine']).find((slide) => slide.type === 'photo-collage');
  assert.doesNotThrow(() => validateAnnualRecap(current));
  assert.throws(() => validateAnnualRecap({ ...current, meetingDays: NaN }), /重新整理/);
  assert.throws(() => validateAnnualRecap({ ...current, daysInYear: 0 }), /重新整理/);
});

test('actual canvas renderer draws current names, counts and valid percentages', async () => {
  const { drawPhotoCollageSlide } = await import('../src/utils/drawPhotoCollage.js');
  const labels = [];
  const context = new Proxy({ fillText: (text) => labels.push(text), measureText: (text) => ({ width: String(text).length * 5 }) }, {
    get: (target, key) => key in target ? target[key] : () => {},
  });
  const current = { ...buildMeetupSlides(items, ['cosine']).find((slide) => slide.type === 'photo-collage'), photos: [], highlights: [] };
  await drawPhotoCollageSlide(context, 440, 956, current);
  assert.ok(labels.includes('admin'));
  assert.ok(labels.includes('cosine'));
  assert.ok(labels.includes('3'));
  assert.ok(labels.includes('最常一起做的活動'));
  assert.ok(labels.includes('晚餐'));
  assert.ok(labels.includes('最常同行的人'));
  assert.ok(labels.includes('Alice'));
  assert.ok(labels.every((label) => !/undefined|NaN/.test(label)));
});

test('nine-photo layout fits mobile visible heights and landscape without crossing safe areas', async () => {
  const { getCollageLayout } = await import('../src/utils/drawPhotoCollage.js');
  for (const [width, height] of [[320, 568], [390, 664], [440, 760], [440, 956], [844, 390]]) {
    const layout = getCollageLayout(width, height, 3, { safeBottom: 34 });
    const bottom = layout.top + layout.rows * layout.cellHeight + (layout.rows - 1) * layout.gap;
    assert.ok(layout.cellHeight > 18, `${width}x${height}: usable photo height`);
    assert.ok(bottom < layout.footerY - 10, `${width}x${height}: photos above footer`);
    assert.ok(layout.footerY < height - 34, `${width}x${height}: footer above safe area`);
    assert.ok(layout.left >= 0);
    assert.ok(layout.left + layout.columns * layout.cellWidth + (layout.columns - 1) * layout.gap <= width);
  }
});

test('top activity gallery only samples that activity, up to twelve photos', () => {
  const photos = Array.from({ length: 20 }, (_, index) => ({ url: `https://example.com/activity-${index}.jpg` }));
  const records = [
    { id: 'a', date: '2026-02-01', participants: ['cosine'], type: '住宿舍', photos },
    { id: 'b', date: '2026-02-02', participants: ['cosine'], type: '住宿舍' },
    { id: 'c', date: '2026-02-03', participants: ['cosine'], type: '晚餐', photos: ['https://example.com/dinner.jpg'] },
  ];
  const activity = buildMeetupSlides(records, ['cosine']).find((slide) => slide.id === 'top-type');
  assert.equal(activity.photos.length, 12);
  assert.ok(activity.photos.every((photo) => photo.type === '住宿舍'));
  assert.equal(activity.count, 2);
});

test('personal Christmas wish is read from the signed-in profile', () => {
  const wish = '聖誕快樂！明年也一起吃好吃的。';
  const recap = buildMeetupSlides(items, ['cosine'], { christmasWishes: { 2026: wish } }).find((slide) => slide.id === 'friend-memory');
  assert.equal(recap.christmasWish, wish);
  assert.ok(recap.highlights.length <= 3);
  const fallback = buildMeetupSlides(items, ['cosine']).find((slide) => slide.id === 'friend-memory');
  assert.ok(fallback.christmasWish.length > 0);
});

test('highlight photos retain the description of their own meetup', () => {
  const records = [
    { id: 'details', date: '2026-01-01', participants: ['cosine'], type: '晚餐', details: '一起吃火鍋', photos: ['https://example.com/one.jpg'] },
    { id: 'description', date: '2026-01-02', participants: ['cosine'], type: '晚餐', description: '散步看聖誕燈', photos: ['https://example.com/two.jpg'] },
  ];
  const recap = buildMeetupSlides(records, ['cosine']).find((slide) => slide.id === 'friend-memory');
  const byMeetup = Object.fromEntries(recap.photos.map((photo) => [photo.meetupId, photo.description]));
  assert.equal(byMeetup.details, '一起吃火鍋');
  assert.equal(byMeetup.description, '散步看聖誕燈');
});

test('profile presentation fields do not change participant identity and meetup IDs pick matching photos', () => {
  const profile = {
    userName: 'Cosine Display', profilePhotoUrl: 'https://example.com/avatar.jpg',
    topFunniestMeetupId: 'a', topWeirdMeetupId: 'c', topExpensiveMeetupId: 'b',
    christmasWish: '給你的專屬聖誕祝福',
  };
  const records = items.map((item) => ({ ...item, photos: [`https://example.com/${item.id}.jpg`] }));
  const recap = buildMeetupSlides(records, ['cosine'], profile).find((slide) => slide.id === 'friend-memory');
  assert.equal(recap.count, 3);
  assert.equal(recap.self, 'Cosine Display');
  assert.equal(recap.selfPhoto.url, profile.profilePhotoUrl);
  assert.equal(recap.christmasWish, profile.christmasWish);
  assert.deepEqual(recap.highlights.map((highlight) => highlight.photo.meetupId), ['a', 'c', 'b']);
  assert.ok(recap.highlights.every((highlight) => !highlight.placeholder));
  const invalid = buildMeetupSlides(records, ['cosine'], { topFunniestMeetupId: 'd' }).find((slide) => slide.id === 'friend-memory');
  assert.equal(invalid.highlights[0].placeholder, false);
  assert.equal(invalid.highlights[0].photo, null);
  assert.match(invalid.highlights[0].caption, /找不到指定活動/);
});

test('P2 and P3 galleries use the activity and companion filters independently', () => {
  const records = [
    { id: 'a', date: '2026-01-01', participants: ['cosine', 'Alice'], type: '晚餐', photos: ['https://example.com/a.jpg'] },
    { id: 'b', date: '2026-01-02', participants: ['cosine', 'Alice'], type: '咖啡', photos: ['https://example.com/b.jpg'] },
    { id: 'c', date: '2026-01-03', participants: ['cosine', 'Bob'], type: '晚餐', photos: ['https://example.com/c.jpg'] },
  ];
  const slides = buildMeetupSlides(records, ['cosine']);
  const activity = slides.find((slide) => slide.id === 'top-type');
  const companion = slides.find((slide) => slide.id === 'top-companion');
  assert.deepEqual(activity.photos.map((photo) => photo.meetupId).sort(), ['a', 'c']);
  assert.deepEqual(companion.photos.map((photo) => photo.meetupId).sort(), ['a', 'b']);
  assert.equal(companion.label, 'Alice');
});


test('manual meetup selection survives shared-image deduplication and retains meetup metadata', () => {
  const records = ['a', 'b'].map((id, index) => ({ id, date: `2026-01-0${index + 1}`,
    participants: ['cosine'], details: `description-${id}`, photos: ['https://example.com/shared.jpg'] }));
  const slide = buildMeetupSlides(records, ['cosine'], { topFunniestMeetupId: 'a', topWeirdMeetupId: 'b' })
    .find((item) => item.id === 'friend-memory');
  assert.deepEqual(slide.highlights.slice(0, 2).map((item) => item.photo.meetupId), ['a', 'b']);
  assert.equal(slide.highlights[0].photo.description, 'description-a');
  assert.equal(slide.highlights[1].photo.date, '2026-01-02');
});

test('configured meetup without photos stays in its category without substituting another meetup', () => {
  const slide = buildMeetupSlides(items, ['cosine'], { topFunniestMeetupId: 'b', topWeirdMeetupId: 'a' })
    .find((item) => item.id === 'friend-memory');
  assert.equal(slide.highlights[0].photo, null);
  assert.equal(slide.highlights[0].date, '2026-10-02');
  assert.equal(slide.highlights[0].caption, '此活動尚未附上照片');
  assert.equal(slide.highlights[1].photo.meetupId, 'a');
  assert.ok(slide.photos.every(Boolean));
});


test('renderer preserves category slots for configured meetups without photos', async () => {
  const { drawPhotoCollageSlide } = await import('../src/utils/drawPhotoCollage.js');
  const labels = [];
  const context = new Proxy({ fillText: (text) => labels.push(text), measureText: (text) => ({ width: String(text).length * 3 }) }, {
    get: (target, key) => key in target ? target[key] : () => {},
  });
  const slide = buildMeetupSlides(items.map((item) => ({ ...item, photos: [] })), ['cosine'], {
    topFunniestMeetupId: 'b', topWeirdMeetupId: 'missing', topExpensiveMeetupId: 'c',
  }).find((item) => item.id === 'friend-memory');
  await drawPhotoCollageSlide(context, 440, 956, slide);
  assert.ok(labels.includes('此活動尚未附上照片'));
  assert.ok(labels.includes('2026-10-02'));
  assert.ok(labels.includes('2026-10-03'));
  assert.ok(labels.includes('最好玩的一次相聚'));
  assert.ok(labels.includes('最奇特的一次相聚'));
  assert.ok(labels.includes('吃最貴的一餐'));
});


test('P3 uses companion profile avatar and display name and retains matched meetup photos', () => {
  const slide = buildMeetupSlides(items, ['cosine'], {}, 2026, 'admin', '', {
    userName: 'Alice Display', profilePhotoUrl: ' https://example.com/alice-avatar.jpg ',
  }).find((item) => item.id === 'top-companion');
  assert.equal(slide.presentation, 'avatar');
  assert.equal(slide.label, 'Alice Display');
  assert.equal(slide.avatar.url, 'https://example.com/alice-avatar.jpg');
  assert.equal(slide.photo, undefined);
  assert.equal(slide.count, 2);
  assert.ok(slide.photos.every((photo) => photo.participants.includes('Alice')));
  const fallback = buildMeetupSlides(items, ['cosine']).find((item) => item.id === 'top-companion');
  assert.equal(fallback.avatar, null);
  assert.equal(fallback.label, 'Alice');
});

test('P2 and P3 show their share once as small text immediately below the meetup count', async () => {
  const { drawActivityStat } = await import('../src/utils/drawActivityStat.js');
  for (const presentation of [undefined, 'avatar']) {
    const labels = [];
    const context = new Proxy({ fillText(text, x, y) { labels.push({ text, y, font: this.font }); }, measureText: (value) => ({ width: String(value).length * 4 }) }, {
      get: (target, key) => key in target ? target[key] : () => {},
    });
    await drawActivityStat(context, 390, 844, { presentation, year: 2026, title: '回顧', label: 'Alice', count: 128, share: 78 });
    const share = labels.filter((item) => item.text === '佔今年相聚的 78%');
    const count = labels.find((item) => item.text.includes('一起 128 次'));
    assert.equal(share.length, 1);
    assert.equal(share[0].y - count.y, 22);
    assert.match(share[0].font, /12px/);
  }
});

test('P3 reveals its centered avatar, moves it up, then reveals event content', async () => {
  const { drawActivityStat } = await import('../src/utils/drawActivityStat.js');
  const stages = [];
  for (const progress of [.2, .45, .65, 1]) {
    const labels = [];
    const arcs = [];
    const context = new Proxy({
      fillText(value) { labels.push({ value, opacity: this.globalAlpha }); },
      arc(...args) { arcs.push(args); },
      measureText: (value) => ({ width: String(value).length * 4 }),
    }, { get: (target, key) => key in target ? target[key] : () => {} });
    await drawActivityStat(context, 390, 844, {
      presentation: 'avatar', label: 'Alice', title: '最常一起玩的朋友', count: 128, share: 78, year: 2026,
    }, { revealOpacity: progress });
    stages.push({ y: arcs[0][1], labels });
  }
  assert.equal(stages[0].y, 422);
  assert.ok(stages[1].y < stages[0].y);
  assert.ok(stages[2].y < stages[1].y);
  assert.equal(stages[2].y, stages[3].y);
  for (const stage of stages.slice(0, 3)) {
    assert.equal(stage.labels.find((label) => label.value === '最常一起玩的朋友').opacity, 0);
    assert.equal(stage.labels.find((label) => label.value === 'Al').opacity, 1);
  }
  assert.equal(stages[3].labels.find((label) => label.value === '最常一起玩的朋友').opacity, 1);
});
