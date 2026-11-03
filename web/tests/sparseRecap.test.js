import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMeetupSlides } from '../src/data/recap.js';
test('under three distinct days omits standalone highlights and shows a warm fallback', () => {
  const items = [1, 1, 2].map((day, i) => ({ id: `${i}`, date: `2026-01-0${day}`, participants: ['朋友'] }));
  const slides = buildMeetupSlides(items, ['朋友']);
  assert.equal(slides.filter((slide) => slide.type === 'highlight').length, 0);
  const annual = slides.find((slide) => slide.id === 'friend-memory');
  assert.match(annual.christmasWish, /下次見面/);
  assert.ok(annual.highlights.every((item) => item.placeholder && typeof item.caption === 'string' && item.caption.trim()));
  assert.ok(buildMeetupSlides([...items, { date: '2026-01-03', participants: ['朋友'] }], ['朋友']).some((slide) => slide.type === 'highlight'));
});

test('a sparse recap shows only selected valid highlights, preserving each category ID', () => {
  const items = [{ id: 'dinner', date: '2026-01-01', participants: ['朋友'], photos: ['https://example.com/a.jpg'] }];
  const slides = buildMeetupSlides(items, ['朋友'], { topFancyMeetupId: 'dinner' });
  const details = slides.filter((slide) => slide.type === 'highlight');
  assert.deepEqual(details.map((slide) => slide.id), ['highlight-fancy']);
  assert.equal(details[0].meetupId, 'dinner');
  assert.equal(slides.find((slide) => slide.id === 'friend-memory').highlights.length, 3);
  assert.equal(buildMeetupSlides(items, ['朋友'], { topFancyMeetupId: 'missing' }).filter((slide) => slide.type === 'highlight').length, 0);
});

test('selected sparse events without photos still display their recorded details', () => {
  const items = [{ id: 'event', date: '2026-01-01', participants: ['朋友'], details: '下次再約' }];
  const details = buildMeetupSlides(items, ['朋友'], { topFunniestMeetupId: 'event', topWeirdMeetupId: 'event' }).filter((slide) => slide.type === 'highlight');
  assert.deepEqual(details.map((slide) => slide.id), ['highlight-fun', 'highlight-weird']);
  assert.equal(details[0].description, '下次再約');
});
