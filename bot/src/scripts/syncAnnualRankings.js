// Run with --write to publish aggregate-only rankings to existing profiles.
const { db } = require('../config/firebase');
const { getParticipantNames } = require('../services/visibility');
const year = Number(process.argv.find((arg) => /^\d{4}$/.test(arg)) || 2026);

function rank(value, values) {
  const position = 1 + values.filter((other) => other > value).length;
  return { topPercent: Math.ceil(position / values.length * 100), total: values.length, position };
}

async function main() {
  const [meetups, profiles] = await Promise.all([
    db.collection('meetups').get(), db.collection('participantProfiles').get(),
  ]);
  const items = meetups.docs.map((doc) => doc.data()).filter((item) => {
    const date = item.date || item.timestamp?.toDate?.() || item.created_at;
    return date && new Date(date).getFullYear() === year;
  });
  const people = profiles.docs.map((profile) => {
    const names = new Set(getParticipantNames(profile.data()));
    const personal = items.filter((item) => (item.participants || [item.friend_name]).some((name) => names.has(name)));
    const activities = {};
    personal.forEach((item) => { if (item.type) activities[item.type] = (activities[item.type] || 0) + 1; });
    return { ref: profile.ref, count: personal.length, activities };
  }).filter((person) => person.count > 0);
  for (const person of people) {
    const activities = {};
    for (const [activity, count] of Object.entries(person.activities)) {
      activities[activity] = rank(count, people.map((other) => other.activities[activity] || 0));
    }
    const result = { meetups: rank(person.count, people.map((other) => other.count)), activities, totals: { allMeetups: items.length }, year, generatedAt: new Date().toISOString() };
    if (process.argv.includes('--write')) await person.ref.set({ annualRankings: { [year]: result } }, { merge: true });
  }
  console.log(`${year}: ${people.length} active profiles, ${items.length} meetups. ${process.argv.includes('--write') ? 'Rankings saved.' : 'Dry run; add --write to save.'}`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
