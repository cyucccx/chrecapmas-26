import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMeetupSlides } from '../src/data/recap.js';

test('the memory gallery includes only this participant’s photographed events from the recap year', () => {
  const items = [
    { id: 'second', date: '2026-05-01', participants: ['Alice'], type: '晚餐', details: '一起吃飯', photos: ['https://example.com/a.jpg', 'https://example.com/b.jpg'] },
    { id: 'same-day', date: '2026-05-01', participants: ['Alice'], description: '另一場相聚', imageUrls: ['https://example.com/c.jpg'] },
    { id: 'first', date: '2026-01-01', participants: ['Alice'], photoUrls: ['https://example.com/d.jpg'] },
    { id: 'no-photo', date: '2026-06-01', participants: ['Alice'], details: '沒有照片' },
    { id: 'other', date: '2026-06-01', participants: ['Bob'], photos: ['https://example.com/private.jpg'] },
    { id: 'other-year', date: '2025-06-01', participants: ['Alice'], photos: ['https://example.com/old.jpg'] },
  ];
  const slides = buildMeetupSlides(items, ['Alice']);
  const events = slides.at(-1).memoryEvents;
  assert.deepEqual(events.map((event) => event.id), ['second', 'same-day', 'first']);
  assert.equal(events[0].description, '一起吃飯');
  assert.equal(events[0].activity, '晚餐');
  assert.deepEqual(events[0].photos.map((photo) => photo.url), ['https://example.com/a.jpg', 'https://example.com/b.jpg']);
  assert.equal(events[1].description, '另一場相聚');
  assert.equal(events[2].description, '');
  assert.equal(slides.find((slide) => slide.id === 'meeting-overview').count, 3);
});

test('the summary has an empty gallery when no event has a photo', () => {
  const slides = buildMeetupSlides([{ id: 'event', date: '2026-01-01', participants: ['Alice'] }], ['Alice']);
  assert.deepEqual(slides.at(-1).memoryEvents, []);
});
