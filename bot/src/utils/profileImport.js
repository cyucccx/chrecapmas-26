const { publicProfiles } = require('./publicProfiles');
const { profileEmails, getParticipantNames } = require('./profileIdentity');
const { buildAnnualRankings } = require('./annualRankings');

// Validate and prepare every change without Firebase access or mutating input.
function planProfileImport(existingProfiles, meetups, imported, year) {
  const profiles = new Map(existingProfiles.map(({ id, data }) => [id, data]));
  const legacyIds = new Set();
  imported.forEach(({ id, data: input }) => {
    const data = { ...input };
    const matches = [...profiles].filter(([key, profile]) => key !== id && key.includes('@') && getParticipantNames(profile).some((name) => data.participantName.includes(name)));
    if (matches.length > 1) throw new Error(`${id} 對應多個舊 profiles，請先合併。`);
    const legacy = matches[0];
    const previous = { ...legacy?.[1], ...profiles.get(id) };
    const emails = [...new Set([...profileEmails(id, previous), ...(legacy ? profileEmails(...legacy) : []), ...(data.email ? [data.email] : [])])];
    Object.assign(data, { emails });
    profiles.set(id, { ...previous, ...data, participantNames: [] });
    if (legacy) { legacyIds.add(legacy[0]); profiles.delete(legacy[0]); }
  });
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
  const matchCounts = new Map();
  for (const { id, data } of imported) {
    const names = getParticipantNames(data);
    const matches = meetups.filter((item) => (item.participants || []).some((name) => names.includes(name)));
    if (!matches.length) throw new Error(`${id} 的 participantName 找不到任何 meetup；請使用活動內的原始名稱或加上別名。`);
    for (const field of ['topFunniestMeetupId', 'topWeirdMeetupId', 'topFancyMeetupId']) {
      const selected = profiles.get(id)[field];
      if (!selected) continue;
      if (!byId.has(selected) || !matches.some((item) => item.id === selected)) throw new Error(`${id} 的 ${field} 不存在或不包含該參與者。`);
    }
    matchCounts.set(id, matches.length);
  }
  const avatars = publicProfiles([...profiles].map(([id, data]) => ({ id, data })));
  const rankings = buildAnnualRankings(meetups, [...profiles].map(([id, data]) => ({ id, data })), year);
  const ranked = new Set(rankings.map(({ id }) => id));
  for (const { id } of imported) if (!ranked.has(id)) throw new Error(`${id} 在 ${year} 年沒有活動，請確認年份與 participantName。`);
  const visibility = new Map(meetups.map((item) => [item.id, [...new Set((item.participants || []).flatMap((name) => {
    const owner = owners.get(name);
    return owner ? profileEmails(owner, profiles.get(owner)) : [];
  }))]]));
  return { profiles, legacyIds, avatars, rankings, visibility, matchCounts };
}
module.exports = { planProfileImport };
