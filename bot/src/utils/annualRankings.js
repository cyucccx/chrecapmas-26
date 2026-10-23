function meetingDate(item) {
  if (typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) return item.date;
  const value = item.timestamp?.toDate?.() || item.created_at || item.date;
  const date = value && new Date(value);
  return date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) : null;
}
function rank(value, values) {
  const position = 1 + values.filter((other) => other > value).length;
  return { topPercent: Math.ceil(position / values.length * 100), total: values.length, position };
}
function buildAnnualRankings(items, profiles, year) {
  const aliases = new Map();
  profiles.forEach(({ id, data }) => [data.participantName, data.participantNames].flat(2).filter((name) => typeof name === 'string' && name.trim()).forEach((name) => aliases.set(name.trim(), id)));
  const people = new Map();
  const annual = items.map((item) => ({ ...item, day: meetingDate(item) })).filter((item) => item.day?.startsWith(`${year}-`));
  for (const item of annual) {
    for (const identity of new Set((item.participants || [item.friend_name]).filter(Boolean).map((name) => aliases.get(name) || `participant:${name}`))) {
      if (!people.has(identity)) people.set(identity, { days: new Set(), activities: new Map() });
      const person = people.get(identity);
      person.days.add(item.day);
      if (item.type) {
        if (!person.activities.has(item.type)) person.activities.set(item.type, new Set());
        person.activities.get(item.type).add(item.day);
      }
    }
  }
  const population = [...people.values()];
  return profiles.filter(({ id }) => people.has(id)).map(({ id }) => {
    const person = people.get(id);
    return { id, result: {
      meetups: rank(person.days.size, population.map((other) => other.days.size)),
      activities: Object.fromEntries([...person.activities].map(([activity, days]) => [activity, rank(days.size, population.map((other) => other.activities.get(activity)?.size || 0))])),
      count: person.days.size, basis: 'distinct-days', population: 'all-participants',
      totals: { allMeetups: annual.length }, year, generatedAt: new Date().toISOString(),
    } };
  });
}
module.exports = { buildAnnualRankings };
