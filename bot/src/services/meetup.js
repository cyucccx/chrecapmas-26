const { db, admin } = require('../config/firebase');
const { getVisibleToEmails } = require('./visibility');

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

async function addPhotoToMeetup(meetupId, photo) {
  const meetupPhoto = {
    id: photo.id,
    bucket: photo.bucket,
    storagePath: photo.storagePath,
    downloadUrl: photo.downloadUrl,
    contentType: photo.contentType
  };

  await db.collection('meetups').doc(meetupId).update({
    photos: admin.firestore.FieldValue.arrayUnion(meetupPhoto),
    photoIds: admin.firestore.FieldValue.arrayUnion(photo.id),
    photoCount: admin.firestore.FieldValue.increment(1),
    updated_at: new Date().toISOString()
  });

  await db.collection('linePhotos').doc(photo.id).update({
    meetupId,
    attached_at: new Date().toISOString()
  });

  return meetupPhoto;
}

module.exports = { getTopFriends, createMeetup, getRecentMeetups, addPhotoToMeetup };
