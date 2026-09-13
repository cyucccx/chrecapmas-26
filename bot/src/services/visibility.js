const { db } = require('../config/firebase');

function getParticipantNames(profile) {
  const rawNames = [
    profile.participantNames,
    profile.participantName,
  ];
  const names = rawNames.flatMap((value) => (
    Array.isArray(value) ? value : [value]
  ));

  return names
    .map((name) => (typeof name === 'string' ? name.trim() : ''))
    .filter(Boolean);
}

async function getParticipantEmailMap() {
  const profileSnapshot = await db.collection('participantProfiles').get();
  const participantEmailMap = new Map();

  profileSnapshot.docs.forEach((doc) => {
    const email = doc.id.toLowerCase();
    const names = getParticipantNames(doc.data());

    if (names.length === 0) {
      console.warn(`No participant names found for ${email}`);
    }

    names.forEach((name) => {
      const emails = participantEmailMap.get(name) || new Set();
      emails.add(email);
      participantEmailMap.set(name, emails);
    });
  });

  return participantEmailMap;
}

async function getVisibleToEmails(participants = []) {
  const participantEmailMap = await getParticipantEmailMap();

  return Array.from(new Set(participants.flatMap((name) => (
    Array.from(participantEmailMap.get(name) || [])
  ))));
}

module.exports = {
  getParticipantNames,
  getParticipantEmailMap,
  getVisibleToEmails,
};
