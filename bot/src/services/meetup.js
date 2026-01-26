const { db, admin } = require('../config/firebase');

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
    return await db.collection('meetups').add({
        ...data,
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        created_at: new Date().toISOString()
    });
}

module.exports = { getTopFriends, createMeetup };
