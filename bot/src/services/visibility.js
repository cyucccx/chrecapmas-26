const { profileEmails, getParticipantNames } = require('../utils/profileIdentity');
const { db } = require('../config/firebase');

async function getParticipantEmailMap() {
  const profileSnapshot = await db.collection('participantProfiles').get();
  const participantEmailMap = new Map();

  profileSnapshot.docs.forEach((doc) => {
    const linkedEmails = profileEmails(doc.id, doc.data());
    const names = getParticipantNames(doc.data());

    if (names.length === 0) {
      console.warn(`No participant names found for ${doc.id}`);
    }

    names.forEach((name) => {
      const emails = participantEmailMap.get(name) || new Set();
      linkedEmails.forEach((email) => emails.add(email));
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
  getParticipantEmailMap,
  getVisibleToEmails,
};
