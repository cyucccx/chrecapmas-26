import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMeetupSlides } from '../src/data/recap.js';
test('under three distinct days omits standalone highlights and shows a warm fallback', () => {
  const items = [1, 1, 2].map((day, i) => ({ id: `${i}`, date: `2026-01-0${day}`, participants: ['朋友'] }));
  const slides = buildMeetupSlides(items, ['朋友']);
  assert.equal(slides.filter((slide) => slide.type === 'highlight').length, 0);
  const annual = slides.find((slide) => slide.id === 'friend-memory');
  assert.match(annual.christmasWish, /下次見面/);
  assert.ok(annual.highlights.every((item) => /下次見面/.test(item.caption)));
  assert.ok(buildMeetupSlides([...items, { date: '2026-01-03', participants: ['朋友'] }], ['朋友']).some((slide) => slide.type === 'highlight'));
});
