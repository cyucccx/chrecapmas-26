const { db } = require('../config/firebase');
const { publicProfiles } = require('../utils/publicProfiles');
async function main() {
  const snapshot = await db.collection('participantProfiles').get();
  const entries = [...publicProfiles(snapshot.docs.map((doc) => ({ id: doc.id, data: doc.data() })))];
  console.log(`朋友頭像索引：${entries.length} 筆，只包含 userName 和 profilePhotoUrl。`);
  if (!process.argv.includes('--write')) { console.log('預覽完成，加上 --write 才寫入。'); return; }
  for (let i = 0; i < entries.length; i += 400) {
    const batch = db.batch();
    entries.slice(i, i + 400).forEach(([name, data]) => batch.set(db.collection('participantAvatars').doc(name), data));
    await batch.commit();
  }
  console.log('朋友頭像同步完成。');
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
