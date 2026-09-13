const { db } = require('../config/firebase');

function getPhotoKey(photo) {
  return photo.messageId || photo.id || photo.storagePath || photo.downloadUrl || photo.url;
}

function normalizePhoto(photo) {
  return {
    id: photo.id,
    messageId: photo.messageId,
    bucket: photo.bucket,
    storagePath: photo.storagePath,
    downloadUrl: photo.downloadUrl,
    contentType: photo.contentType
  };
}

function mergePhotos(existingPhotos, linePhotos) {
  const photosByKey = new Map();

  existingPhotos.forEach((photo) => {
    const key = getPhotoKey(photo);
    if (key) {
      photosByKey.set(key, photo);
    }
  });

  linePhotos.forEach((photo) => {
    const normalizedPhoto = normalizePhoto(photo);
    const key = getPhotoKey(normalizedPhoto);
    if (key) {
      photosByKey.set(key, {
        ...(photosByKey.get(key) || {}),
        ...normalizedPhoto
      });
    }
  });

  return Array.from(photosByKey.values());
}

async function syncPhotosToMeetups() {
  const linePhotoSnapshot = await db.collection('linePhotos').get();
  const photosByMeetupId = new Map();

  linePhotoSnapshot.docs.forEach((doc) => {
    const photo = { id: doc.id, ...doc.data() };
    if (!photo.meetupId) return;

    const photos = photosByMeetupId.get(photo.meetupId) || [];
    photos.push(photo);
    photosByMeetupId.set(photo.meetupId, photos);
  });

  console.log(`Loaded photos for ${photosByMeetupId.size} meetup document(s).`);

  let batch = db.batch();
  let batchSize = 0;
  let updated = 0;

  for (const [meetupId, linePhotos] of photosByMeetupId.entries()) {
    const meetupRef = db.collection('meetups').doc(meetupId);
    const meetupSnapshot = await meetupRef.get();

    if (!meetupSnapshot.exists) {
      console.warn(`Skipping missing meetup ${meetupId}`);
      continue;
    }

    const meetup = meetupSnapshot.data();
    const photos = mergePhotos(
      Array.isArray(meetup.photos) ? meetup.photos : [],
      linePhotos
    );
    const photoIds = photos.map((photo) => photo.id).filter(Boolean);

    batch.update(meetupRef, {
      photos,
      photoIds,
      photoCount: photos.length,
      updated_at: new Date().toISOString()
    });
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

  console.log(`Synced photos on ${updated} meetup document(s).`);
}

if (require.main === module) {
  syncPhotosToMeetups()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { syncPhotosToMeetups };
