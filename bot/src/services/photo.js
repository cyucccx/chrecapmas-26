const crypto = require('crypto');
const { client } = require('../config/line');
const { admin, bucket, db } = require('../config/firebase');

function streamToBuffer(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];

    stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

function getStorageDownloadUrl(bucketName, filePath, token) {
  const encodedPath = encodeURIComponent(filePath);
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media&token=${token}`;
}

async function saveLineImage({ messageId, userId }) {
  if (!bucket) {
    throw new Error('Missing FIREBASE_STORAGE_BUCKET. Set it to your Firebase Storage bucket name.');
  }

  const contentStream = await client.getMessageContent(messageId);
  const imageBuffer = await streamToBuffer(contentStream);
  const token = crypto.randomUUID();
  const date = new Date();
  const datePrefix = date.toISOString().slice(0, 10);
  const filePath = `line-images/${datePrefix}/${messageId}.jpg`;
  const file = bucket.file(filePath);
  const contentType = 'image/jpeg';

  await file.save(imageBuffer, {
    resumable: false,
    metadata: {
      contentType,
      metadata: {
        firebaseStorageDownloadTokens: token,
        lineMessageId: messageId,
        lineUserId: userId
      }
    }
  });

  const downloadUrl = getStorageDownloadUrl(bucket.name, filePath, token);
  const photoRef = await db.collection('linePhotos').add({
    source: 'line',
    userId,
    messageId,
    bucket: bucket.name,
    storagePath: filePath,
    downloadUrl,
    contentType,
    size: imageBuffer.length,
    created_at: date.toISOString(),
    timestamp: admin.firestore.FieldValue.serverTimestamp()
  });

  return {
    id: photoRef.id,
    bucket: bucket.name,
    storagePath: filePath,
    downloadUrl,
    contentType
  };
}

module.exports = { saveLineImage };
