// Legacy document reads may be denied after migration, while an email query
// succeeds. A failed optional lookup must not discard a valid named profile.
export function resolveProfileLookups(results) {
  const matches = new Map();
  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    const snapshot = result.value;
    if (snapshot.docs) snapshot.docs.forEach((item) => matches.set(item.id, item));
    else if (snapshot.exists()) matches.set(snapshot.id, snapshot);
  }
  const named = [...matches.values()].filter((item) => !item.id.includes('@'));
  if (named.length > 1) throw new Error('此帳號對應多個 participant profiles，請先修正 email 對應。');
  const selected = named[0] || [...matches.values()][0];
  if (selected) return { ...selected.data(), profileId: selected.id };
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) {
    const error = new Error(failed.reason?.code === 'permission-denied'
      ? '無法讀取個人資料：Firestore 規則尚未允許以 email/emails 查詢名稱索引的 participantProfiles。請更新 profile 讀取規則。'
      : failed.reason?.message || '讀取個人資料失敗，請稍後重試。');
    error.code = 'recap/profile-read';
    throw error;
  }
  throw new Error('此登入帳號尚未綁定 participant profile，請確認 profile 的 email/emails 欄位。');
}
