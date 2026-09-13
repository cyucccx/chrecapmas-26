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

function getDownloadTokenFromMetadata(metadata) {
  const tokens = metadata?.metadata?.firebaseStorageDownloadTokens;
  return typeof tokens === 'string' ? tokens.split(',')[0] : '';
}

function getPhotoPayload(photoId, data) {
  return {
    id: photoId,
    bucket: data.bucket,
    storagePath: data.storagePath,
    downloadUrl: data.downloadUrl,
    contentType: data.contentType,
    messageId: data.messageId
  };
}

async function waitForUploadedPhoto(photoRef, attempts = 6) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const snapshot = await photoRef.get();
    const data = snapshot.data();

    if (data?.downloadUrl) {
      return getPhotoPayload(photoRef.id, data);
    }

    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Photo upload for LINE message ${photoRef.id} is still pending.`);
}

async function findLegacyPhotoByMessageId(messageId) {
  const snapshot = await db.collection('linePhotos')
    .where('messageId', '==', messageId)
    .limit(1)
    .get();

  if (snapshot.empty) return null;

  return snapshot.docs[0];
}

async function saveLineImage({ messageId, userId }) {
  if (!bucket) {
    throw new Error('Missing FIREBASE_STORAGE_BUCKET. Set it to your Firebase Storage bucket name.');
  }

  const photoRef = db.collection('linePhotos').doc(messageId);
  const existingSnapshot = await photoRef.get();

  if (existingSnapshot.exists) {
    const existingPhoto = existingSnapshot.data();

    if (existingPhoto.downloadUrl) {
      return getPhotoPayload(photoRef.id, existingPhoto);
    }

    return waitForUploadedPhoto(photoRef);
  }

  const legacyPhoto = await findLegacyPhotoByMessageId(messageId);

  if (legacyPhoto) {
    const legacyData = legacyPhoto.data();
    await photoRef.set({
      ...legacyData,
      migratedFromPhotoId: legacyPhoto.id,
      updated_at: new Date().toISOString()
    }, { merge: true });

    if (legacyData.downloadUrl) {
      return getPhotoPayload(photoRef.id, legacyData);
    }

    return waitForUploadedPhoto(photoRef);
  }

  const date = new Date();
  const datePrefix = date.toISOString().slice(0, 10);
  const filePath = `line-images/${datePrefix}/${messageId}.jpg`;
  const contentType = 'image/jpeg';
  const token = crypto.randomUUID();
  let shouldUpload = false;

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(photoRef);

    if (snapshot.exists) {
      return;
    }

    transaction.create(photoRef, {
      source: 'line',
      userId,
      messageId,
      bucket: bucket.name,
      storagePath: filePath,
      contentType,
      uploadStatus: 'uploading',
      created_at: date.toISOString(),
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });
    shouldUpload = true;
  });

  if (!shouldUpload) {
    return waitForUploadedPhoto(photoRef);
  }

  const contentStream = await client.getMessageContent(messageId);
  const imageBuffer = await streamToBuffer(contentStream);
  const file = bucket.file(filePath);
  let downloadToken = token;

  try {
    await file.save(imageBuffer, {
      resumable: false,
      preconditionOpts: {
        ifGenerationMatch: 0
      },
      metadata: {
        contentType,
        metadata: {
          firebaseStorageDownloadTokens: token,
          lineMessageId: messageId,
          lineUserId: userId
        }
      }
    });
  } catch (err) {
    if (err.code === 412) {
      const [metadata] = await file.getMetadata();
      downloadToken = getDownloadTokenFromMetadata(metadata);

      if (!downloadToken) {
        throw new Error(`Storage object already exists for ${messageId}, but no download token was found.`);
      }
    } else {
      await photoRef.set({
        uploadStatus: 'failed',
        uploadError: err.message,
        updated_at: new Date().toISOString()
      }, { merge: true });
      throw err;
    }
  }

  const downloadUrl = getStorageDownloadUrl(bucket.name, filePath, downloadToken);
  await photoRef.set({
    downloadUrl,
    size: imageBuffer.length,
    uploadStatus: 'uploaded',
    updated_at: new Date().toISOString()
  }, { merge: true });

  return {
    id: messageId,
    bucket: bucket.name,
    storagePath: filePath,
    downloadUrl,
    contentType,
    messageId
  };
}

async function deleteLinePhoto(photo) {
  const photoId = photo.id || photo.messageId;

  if (bucket && photo.storagePath) {
    await bucket.file(photo.storagePath).delete({ ignoreNotFound: true });
  }

  if (photoId) {
    await db.collection('linePhotos').doc(photoId).delete();
  }
}

module.exports = { saveLineImage, deleteLinePhoto };
