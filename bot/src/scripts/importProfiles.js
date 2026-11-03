const { planProfileImport } = require('../utils/profileImport');
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { readProfileCsv, decodeProfileCsv } = require('../utils/profileCsv');

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { year: { type: 'string', default: '2026' }, encoding: { type: 'string', default: 'auto' }, write: { type: 'boolean', default: false } },
  });
  const [file] = positionals;
  const year = Number(values.year);
  if (positionals.length !== 1 || !/^\d{4}$/.test(values.year) || year < 2000 || year > 2100) {
    throw new Error('用法：npm --prefix bot run import:profiles -- ./profiles.csv [--year=2026] [--encoding=big5] [--write]');
  }
  const decoded = decodeProfileCsv(fs.readFileSync(file), values.encoding);
  const imported = readProfileCsv(decoded.text);
  console.log(`CSV 編碼：${decoded.encoding}；${imported.length} 筆 profiles。`);
  const { db } = require('../config/firebase');
  const [profileSnapshot, meetupSnapshot] = await Promise.all([db.collection('participantProfiles').get(), db.collection('meetups').get()]);
  const meetups = meetupSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  const existing = profileSnapshot.docs.map((doc) => ({ id: doc.id, data: doc.data() }));
  const { profiles, legacyIds, avatars, rankings, visibility, matchCounts } = planProfileImport(existing, meetups, imported, year);
  for (const [id, count] of matchCounts) console.log(`${id}：符合 ${count} 筆活動`);
  console.log(`檢查通過：${imported.length} 個 profiles、${meetups.length} 筆活動權限、${rankings.length} 個年度排名。`);
  if (!values.write) { console.log('目前為預覽，未寫入。加上 --write 即可匯入並同步。'); return; }
  // All input validation completes before the first write. Re-running repairs a partial network failure.
  const writes = [
    ...[...avatars].map(([name, data]) => (batch) => batch.set(db.collection('participantAvatars').doc(name), data)),
    ...imported.map(({ id }) => (batch) => batch.set(db.collection('participantProfiles').doc(id), profiles.get(id), { merge: true })),
    ...meetups.map((item) => (batch) => batch.update(db.collection('meetups').doc(item.id), { visibleToEmails: visibility.get(item.id) })),
    ...[...legacyIds].map((id) => (batch) => batch.delete(db.collection('participantProfiles').doc(id))),
    ...rankings.map(({ id, result }) => (batch) => batch.set(db.collection('participantProfiles').doc(id), { annualRankings: { [year]: result } }, { merge: true })),
  ];
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch(); writes.slice(i, i + 400).forEach((write) => write(batch)); await batch.commit();
  }
  console.log('匯入完成，讀取名單與年度排名已同步；重新整理網頁即可。');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
