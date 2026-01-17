'use strict';

const line = require('@line/bot-sdk');
const express = require('express');
const dotenv = require('dotenv');
const admin = require('firebase-admin');

const serviceAccount = require('../chrecapmas-26-firebase-adminsdk-fbsvc-ce0dff32fd.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

dotenv.config();

// LINE config
const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET,
};

// Create client
const client = new line.Client(config);

// Create express app
const app = express();

// Webhook route
app.post('/callback', line.middleware(config), (req, res) => {
  console.log('Received events:', JSON.stringify(req.body.events, null, 2));
  Promise
    .all(req.body.events.map(handleEvent))
    .then((result) => res.json(result))
    .catch((err) => {
      console.error(err);
      res.status(500).end();
    });
});

// Event handler
async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') {
    // ignore non-text-message event
    return Promise.resolve(null);
  }

  const userMsg = event.message.text;
  const userId = event.source.userId;
  const replyToken = event.replyToken;

  // 5. Check Authorization
  const adminId = process.env.ADMIN_ID;

  if (userId !== adminId) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '施工中⋯⋯敬請期待'
    });
  }

  // 6. Write to Firebase
  await db.collection('meetups').add({
    friend_name: userMsg,
    userId: userId,
    type: "見面",
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
    created_at: new Date().toISOString()
  });

  // 7. Reply to LINE
  return client.replyMessage(replyToken, {
    type: 'text',
    text: `🔥 Node.js 後端回報：\n已將「${userMsg}」存入 Firebase！`
  });
}

// Listen on port
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`listening on ${port}`);
});
