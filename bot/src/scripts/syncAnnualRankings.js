// Dry run by default; --write publishes aggregate-only rankings to existing profiles.
const { db } = require('../config/firebase');
const { buildAnnualRankings } = require('../utils/annualRankings');
const year = Number(process.argv.find((arg) => /^\d{4}$/.test(arg)) || 2026);
async function main() {
  const [meetups, profiles] = await Promise.all([db.collection('meetups').get(), db.collection('participantProfiles').get()]);
  const results = buildAnnualRankings(meetups.docs.map((item) => item.data()), profiles.docs.map((item) => ({ id: item.id, data: item.data() })), year);
  if (process.argv.includes('--write')) {
    for (const { id, result } of results) await db.collection('participantProfiles').doc(id).set({ annualRankings: { [year]: result } }, { merge: true });
  }
  console.log(`${year}: ${results.length} profiles; rankings use distinct meeting days across all recorded participants. ${process.argv.includes('--write') ? 'Saved.' : 'Dry run; add --write to save.'}`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
