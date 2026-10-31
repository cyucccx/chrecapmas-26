import test from 'node:test';
import assert from 'node:assert/strict';
import rankings from '../../bot/src/utils/annualRankings.js';
import { buildMeetupSlides } from '../src/data/recap.js';

const records = [
    { date: '2026-01-01', participants: ['Alice', 'Alice Alias', 'Bob', 'Unregistered'], type: '晚餐' },
    { date: '2026-01-01', participants: ['Alice'], type: '晚餐' },
    { date: '2026-01-02', participants: ['Bob'], type: '晚餐' },
];
const profiles = [{ id: 'alice', data: { participantName: ['Alice', 'Alice Alias'] } }, { id: 'bob', data: { participantName: 'Bob' } }];
test('P2 includes every unique authorized photo without imposing a sample limit', () => {
    const photos = Array.from({ length: 50 }, (_, index) => `https://example.com/${index}.jpg`);
    const items = [{ id: 'one', date: '2026-01-01', participants: ['Alice'], photos }, { id: 'two', date: '2026-01-01', participants: ['Alice'], photos: [photos[0]] }];
    const slide = buildMeetupSlides(items, ['Alice'])[1];
    assert.equal(slide.count, 1);
    assert.equal(slide.photos.length, 50);
    assert.equal(slide.deferPhotos, true);
});
test('frontend rejects stale or incompatible rankings and accepts the distinct-days ranking', () => {
    const result = rankings.buildAnnualRankings(records, profiles, 2026)[0].result;
    const overview = (ranking) => buildMeetupSlides(records, ['Alice', 'Alice Alias'], { annualRankings: { 2026: ranking } })[1];
    assert.deepEqual(overview(result).meetingRank, result.meetups);
    assert.equal(overview({ ...result, basis: undefined }).meetingRank, null);
    assert.equal(overview({ ...result, count: 99 }).meetingRank, null);
});
test('fancy selection supports the new field and preserves the former expensive ID', () => {
    const items = ['old', 'new', 'third'].map((id, index) => ({ id, date: `2026-01-0${index + 1}`, participants: ['Alice'], photos: [`https://example.com/${id}.jpg`] }));
    const fancy = (profile) => buildMeetupSlides(items, ['Alice'], profile).find((slide) => slide.id === 'highlight-fancy');
    assert.equal(fancy({ topExpensiveMeetupId: 'old' }).photo.meetupId, 'old');
    assert.equal(fancy({ topExpensiveMeetupId: 'old', topFancyMeetupId: 'new' }).photo.meetupId, 'new');
    assert.equal(fancy({}).title, 'Most Fancy');
});
