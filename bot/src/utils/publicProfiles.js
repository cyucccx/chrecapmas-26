const { getParticipantNames } = require('./profileIdentity');
function publicProfiles(profiles) {
  const result = new Map();
  for (const { data } of profiles) {
    const names = getParticipantNames(data);
    for (const name of names) {
      if (name.includes('/')) throw new Error(`頭像索引名稱不能包含 /：${name}`);
      if (result.has(name)) throw new Error(`頭像索引名稱重複：${name}`);
      result.set(name, { userName: typeof data.userName === 'string' && data.userName.trim() ? data.userName.trim() : name, profilePhotoUrl: typeof data.profilePhotoUrl === 'string' ? data.profilePhotoUrl.trim() : '' });
    }
  }
  return result;
}
module.exports = { publicProfiles };
