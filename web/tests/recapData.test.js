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
  assert.equal(slides[0].duration, 8);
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
  assert.equal(wall.photos.length, 9);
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
  const context = new Proxy({ fillText: (text) => labels.push(text) }, {
    get: (target, key) => key in target ? target[key] : () => {},
  });
  const current = { ...buildMeetupSlides(items, ['cosine']).find((slide) => slide.type === 'photo-collage'), photos: [] };
  await drawPhotoCollageSlide(context, 440, 956, current);
  assert.ok(labels.includes('admin ＆ cosine'));
  assert.ok(labels.includes('3'));
  assert.ok(labels.includes('最常一起 晚餐 · 2 次'));
  assert.ok(labels.includes('最常同行 Alice · 2 次'));
  assert.ok(labels.some((label) => label.includes('3 個相見日 / 全年 365 天')));
  assert.ok(labels.every((label) => !/undefined|NaN/.test(label)));
});

test('nine-photo layout fits mobile visible heights and landscape without crossing safe areas', async () => {
  const { getCollageLayout } = await import('../src/utils/drawPhotoCollage.js');
  for (const [width, height] of [[320, 568], [390, 664], [440, 760], [440, 956], [844, 390]]) {
    const layout = getCollageLayout(width, height, 9, { safeBottom: 34 });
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
