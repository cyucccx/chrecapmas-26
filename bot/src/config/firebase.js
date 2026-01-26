const admin = require('firebase-admin');
const serviceAccount = require('../../chrecapmas-26-firebase-adminsdk-fbsvc-ce0dff32fd.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

module.exports = { admin, db };
