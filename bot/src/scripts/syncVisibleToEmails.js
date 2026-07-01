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

async function syncVisibleToEmails() {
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

  console.log(`Loaded ${participantEmailMap.size} participant name mapping(s).`);

  const meetupSnapshot = await db.collection('meetups').get();
  let batch = db.batch();
  let batchSize = 0;
  let updated = 0;

  for (const doc of meetupSnapshot.docs) {
    const participants = doc.data().participants || [];
    const visibleToEmails = Array.from(new Set(participants.flatMap((name) => (
      Array.from(participantEmailMap.get(name) || [])
    ))));

    if (participants.length > 0 && visibleToEmails.length === 0) {
      console.warn(`No email match for meetup ${doc.id}: ${participants.join(', ')}`);
    }

    batch.update(doc.ref, { visibleToEmails });
    batchSize += 1;
    updated += 1;

    if (batchSize === 450) {
      await batch.commit();
      batch = db.batch();
      batchSize = 0;
    }
  }

  if (batchSize > 0) {
    await batch.commit();
  }

  console.log(`Synced visibleToEmails on ${updated} meetup document(s).`);
}

syncVisibleToEmails()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
