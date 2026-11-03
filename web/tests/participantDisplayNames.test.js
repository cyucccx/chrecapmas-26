import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMeetupSlides } from '../src/data/recap.js';
test('event participants use usernames without changing identity, order or meeting counts', () => {
 const items = [1, 2, 3].map((day) => ({ id: String(day), date: `2026-01-0${day}`, participants: ['理解', '貝貝', '未設定'], photos: [`https://example.com/${day}.jpg`] }));
 const slides = buildMeetupSlides(items, ['理解'], { userName: '小狗博' }, 2026, 'admin', '', null, { 理解: '舊名稱', 貝貝: '貝貝的顯示名稱', 未設定: '' });
 const highlights = slides.filter((slide) => slide.type === 'highlight');
 for (const slide of highlights) {
  assert.deepEqual(slide.participants, ['理解', '貝貝', '未設定']);
  assert.deepEqual(slide.participantDisplayNames, ['小狗博', '貝貝的顯示名稱', '未設定']);
 }
 assert.equal(slides.find((slide) => slide.id === 'meeting-overview').count, 3);
});
