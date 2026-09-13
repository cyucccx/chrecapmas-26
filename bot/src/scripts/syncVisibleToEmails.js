const { db } = require('../config/firebase');
const { getParticipantEmailMap } = require('../services/visibility');

async function syncVisibleToEmails() {
  const participantEmailMap = await getParticipantEmailMap();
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

if (require.main === module) {
  syncVisibleToEmails()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { syncVisibleToEmails };
