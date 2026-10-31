const { publicProfiles } = require('../utils/publicProfiles');
const { profileEmails, getParticipantNames } = require('../utils/profileIdentity');
const fs = require('node:fs');
const { readProfileCsv, decodeProfileCsv } = require('../utils/profileCsv');
const { buildAnnualRankings } = require('../utils/annualRankings');

async function main() {
  const args = process.argv.slice(2);
  const file = args.find((arg) => !arg.startsWith('--'));
  const year = Number(args.find((arg) => arg.startsWith('--year='))?.split('=')[1] || 2026);
  if (!file || !Number.isInteger(year) || year < 2000 || year > 2100 || args.some((arg) => arg.startsWith('--') && arg !== '--write' && !/^--year=\d{4}$/.test(arg) && !/^--encoding=(utf-8|big5|utf-16le|utf-16be)$/.test(arg))) throw new Error('用法：npm --prefix bot run import:profiles -- ./profiles.csv [--year=2026] [--encoding=big5] [--write]');
  const encoding = args.find((arg) => arg.startsWith('--encoding='))?.split('=')[1] || 'auto';
  const decoded = decodeProfileCsv(fs.readFileSync(file), encoding);
  const imported = readProfileCsv(decoded.text);
  console.log(`CSV 編碼：${decoded.encoding}；${imported.length} 筆 profiles。`);
  const { db } = require('../config/firebase');
  const [profileSnapshot, meetupSnapshot] = await Promise.all([db.collection('participantProfiles').get(), db.collection('meetups').get()]);
  const profiles = new Map(profileSnapshot.docs.map((doc) => [doc.id, doc.data()]));
  const legacyIds = new Set();
  imported.forEach(({ id, data }) => {
    const matches = [...profiles].filter(([key, profile]) => key !== id && key.includes('@') && getParticipantNames(profile).some((name) => data.participantName.includes(name)));
    if (matches.length > 1) throw new Error(`${id} 對應多個舊 profiles，請先合併。`);
    const legacy = matches[0];
    const previous = { ...legacy?.[1], ...profiles.get(id) };
    const emails = [...new Set([...profileEmails(id, previous), ...(legacy ? profileEmails(...legacy) : []), ...(data.email ? [data.email] : [])])];
    Object.assign(data, { emails });
    profiles.set(id, { ...previous, ...data, participantNames: [] });
    if (legacy) { legacyIds.add(legacy[0]); profiles.delete(legacy[0]); }
  });
  const meetups = meetupSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }));
  const byId = new Map(meetups.map((item) => [item.id, item]));
  const emailOwners = new Map();
  for (const [id, profile] of profiles) for (const email of profileEmails(id, profile)) {
    if (emailOwners.has(email) && emailOwners.get(email) !== id) throw new Error(`${email} 綁定多個 profiles，請先修正。`);
    emailOwners.set(email, id);
  }
  const owners = new Map();
  for (const [email, profile] of profiles) for (const name of getParticipantNames(profile)) {
    if (owners.has(name) && owners.get(name) !== email) throw new Error(`名稱「${name}」對應多個帳號，請先修正。`);
    owners.set(name, email);
  }
  for (const { id, data } of imported) {
    const names = getParticipantNames(data);
    const matches = meetups.filter((item) => (item.participants || []).some((name) => names.includes(name)));
    if (!matches.length) throw new Error(`${id} 的 participantName 找不到任何 meetup；請使用活動內的原始名稱或加上別名。`);
    for (const field of ['topFunniestMeetupId', 'topWeirdMeetupId', 'topFancyMeetupId']) {
      const selected = profiles.get(id)[field];
      if (!selected) continue;
      if (!byId.has(selected) || !matches.some((item) => item.id === selected)) throw new Error(`${id} 的 ${field} 不存在或不包含該參與者。`);
    }
    console.log(`${id}：符合 ${matches.length} 筆活動`);
  }
  const avatars = publicProfiles([...profiles].map(([id, data]) => ({ id, data })));
  const rankings = buildAnnualRankings(meetups, [...profiles].map(([id, data]) => ({ id, data })), year);
  const ranked = new Set(rankings.map(({ id }) => id));
  for (const { id } of imported) if (!ranked.has(id)) throw new Error(`${id} 在 ${year} 年沒有活動，請確認年份與 participantName。`);
  console.log(`檢查通過：${imported.length} 個 profiles、${meetups.length} 筆活動權限、${rankings.length} 個年度排名。`);
  if (!args.includes('--write')) { console.log('目前為預覽，未寫入。加上 --write 即可匯入並同步。'); return; }
  // All input validation completes before the first write. Re-running repairs a partial network failure.
  const writes = [
    ...[...avatars].map(([name, data]) => (batch) => batch.set(db.collection('participantAvatars').doc(name), data)),
    ...imported.map(({ id }) => (batch) => batch.set(db.collection('participantProfiles').doc(id), profiles.get(id), { merge: true })),
    ...meetups.map((item) => (batch) => batch.update(db.collection('meetups').doc(item.id), { visibleToEmails: [...new Set((item.participants || []).flatMap((name) => owners.has(name) ? profileEmails(owners.get(name), profiles.get(owners.get(name))) : []))] })),
    ...[...legacyIds].map((id) => (batch) => batch.delete(db.collection('participantProfiles').doc(id))),
    ...rankings.map(({ id, result }) => (batch) => batch.set(db.collection('participantProfiles').doc(id), { annualRankings: { [year]: result } }, { merge: true })),
  ];
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch(); writes.slice(i, i + 400).forEach((write) => write(batch)); await batch.commit();
  }
  console.log('匯入完成，讀取名單與年度排名已同步；重新整理網頁即可。');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
