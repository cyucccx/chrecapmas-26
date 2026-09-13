const { db, bucket } = require('../config/firebase');

async function cleanupOrphanPhotos({ dryRun = true } = {}) {
  if (!bucket) {
    throw new Error('Missing FIREBASE_STORAGE_BUCKET. Set it before cleaning Storage objects.');
  }

  const snapshot = await db.collection('linePhotos').get();
  const orphanDocs = snapshot.docs.filter((doc) => !doc.data().meetupId);

  console.log(`Found ${orphanDocs.length} orphan linePhotos document(s).`);

  for (const doc of orphanDocs) {
    const photo = doc.data();
    const storagePath = photo.storagePath;

    if (dryRun) {
      console.log(`[dry-run] Would delete linePhotos/${doc.id}${storagePath ? ` and ${storagePath}` : ''}`);
      continue;
    }

    if (storagePath) {
      await bucket.file(storagePath).delete({ ignoreNotFound: true });
    }

    await doc.ref.delete();
    console.log(`Deleted linePhotos/${doc.id}${storagePath ? ` and ${storagePath}` : ''}`);
  }
}

if (require.main === module) {
  cleanupOrphanPhotos({ dryRun: !process.argv.includes('--confirm') })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { cleanupOrphanPhotos };
