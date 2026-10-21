const { db, admin } = require('../config/firebase');
const { getVisibleToEmails } = require('./visibility');

function getPhotoKey(photo) {
  return photo.messageId || photo.id || photo.storagePath || photo.downloadUrl;
}

function dedupePhotos(photos) {
  const photosByKey = new Map();

  photos.forEach((photo) => {
    const key = getPhotoKey(photo);
    if (key) {
      photosByKey.set(key, {
        ...(photosByKey.get(key) || {}),
        ...photo
      });
    }
  });

  return Array.from(photosByKey.values());
}

async function getTopFriends() {
  try {
    const snapshot = await db.collection('meetups')
      .orderBy('timestamp', 'desc')
      .get();

    const frequency = {};
    snapshot.forEach(doc => {
      const data = doc.data();
      const names = data.participants || (data.friend_name ? [data.friend_name] : []);
      
      names.forEach(name => {
        frequency[name] = (frequency[name] || 0) + 1;
      });
    });
    console.log(frequency);

    return Object.entries(frequency)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 13)
      .map(([name]) => name);
  } catch (err) {
    console.error('Error fetching top friends:', err);
    return [];
  }
}

async function createMeetup(data) {
    const participants = data.participants || [];
    const visibleToEmails = await getVisibleToEmails(participants);

    if (participants.length > 0 && visibleToEmails.length === 0) {
      console.warn(`No visibleToEmails match for new meetup: ${participants.join(', ')}`);
    }

    return await db.collection('meetups').add({
        ...data,
        visibleToEmails,
        photos: [],
        photoIds: [],
        photoCount: 0,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        created_at: new Date().toISOString()
    });
}

async function getRecentMeetups(limit = 10) {
  const snapshot = await db.collection('meetups')
    .orderBy('timestamp', 'desc')
    .limit(limit)
    .get();

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
}

async function meetupExists(meetupId) {
  if (!meetupId) return false;

  const snapshot = await db.collection('meetups').doc(meetupId).get();
  return snapshot.exists;
}

async function addPhotoToMeetup(meetupId, photo) {
  const meetupPhoto = {
    id: photo.id,
    messageId: photo.messageId,
    bucket: photo.bucket,
    storagePath: photo.storagePath,
    downloadUrl: photo.downloadUrl,
    contentType: photo.contentType
  };
  const meetupRef = db.collection('meetups').doc(meetupId);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(meetupRef);

    if (!snapshot.exists) {
      throw new Error(`Meetup ${meetupId} does not exist.`);
    }

    const meetup = snapshot.data();
    const existingPhotos = Array.isArray(meetup.photos) ? meetup.photos : [];
    const existingPhotoIds = Array.isArray(meetup.photoIds) ? meetup.photoIds : [];
    const photoKey = getPhotoKey(meetupPhoto);
    const hasPhoto = existingPhotos.some((existingPhoto) => (
      existingPhoto.id === photoKey ||
      existingPhoto.messageId === photo.messageId ||
      existingPhoto.storagePath === photo.storagePath
    )) || existingPhotoIds.includes(photoKey);

    if (hasPhoto) {
      const photos = dedupePhotos(existingPhotos.map((existingPhoto) => (
        getPhotoKey(existingPhoto) === photoKey ||
        existingPhoto.messageId === photo.messageId ||
        existingPhoto.storagePath === photo.storagePath
          ? { ...existingPhoto, ...meetupPhoto }
          : existingPhoto
      )));
      const photoIds = Array.from(new Set([
        ...existingPhotoIds,
        ...photos.map((existingPhoto) => getPhotoKey(existingPhoto))
      ].filter(Boolean)));

      transaction.update(meetupRef, {
        photos,
        photoIds,
        photoCount: photos.length,
        updated_at: new Date().toISOString()
      });
      return;
    }

    const photos = dedupePhotos([...existingPhotos, meetupPhoto]);
    const photoIds = Array.from(new Set(photos.map((existingPhoto) => (
      getPhotoKey(existingPhoto)
    )).filter(Boolean)));

    transaction.update(meetupRef, {
      photos,
      photoIds,
      photoCount: photos.length,
      updated_at: new Date().toISOString()
    });
  });

  await db.collection('linePhotos').doc(photo.id).update({
    meetupId,
    attached_at: new Date().toISOString()
  });

  return meetupPhoto;
}

async function removePhotosFromMeetup(meetupId, photosToRemove) {
  const removeKeys = new Set(photosToRemove.map((photo) => getPhotoKey(photo)).filter(Boolean));
  if (removeKeys.size === 0) return;

  const meetupRef = db.collection('meetups').doc(meetupId);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(meetupRef);
    if (!snapshot.exists) return;

    const meetup = snapshot.data();
    const existingPhotos = Array.isArray(meetup.photos) ? meetup.photos : [];
    const photos = existingPhotos.filter((photo) => !removeKeys.has(getPhotoKey(photo)));
    const photoIds = Array.from(new Set(photos.map((photo) => getPhotoKey(photo)).filter(Boolean)));

    transaction.update(meetupRef, {
      photos,
      photoIds,
      photoCount: photos.length,
      updated_at: new Date().toISOString()
    });
  });
}

async function deleteMeetup(meetupId) {
  await db.collection('meetups').doc(meetupId).delete();
}

module.exports = {
  getTopFriends,
  createMeetup,
  getRecentMeetups,
  meetupExists,
  addPhotoToMeetup,
  removePhotosFromMeetup,
  deleteMeetup
};
