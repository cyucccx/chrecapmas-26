const FIELDS = ['email', 'participantName', 'userName', 'profilePhotoUrl', 'topFunniestMeetupId', 'topWeirdMeetupId', 'topFancyMeetupId', 'christmasWish'];

// RFC 4180 quoting, including Excel BOM, embedded commas and multiline wishes.
function parseCsv(text) {
  const rows = []; let row = [], value = '', quoted = false, closed = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { value += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else value += char;
    } else if (char === '"' && !value && !closed) quoted = true;
    else if (char === ',' || char === '\n' || char === '\r') {
      row.push(value); value = ''; closed = false;
      if (char !== ',') { if (row.some((cell) => cell.trim())) rows.push(row); row = []; if (char === '\r' && text[i + 1] === '\n') i++; }
    } else {
      if (closed || char === '"') throw new Error('CSV 引號格式錯誤，請使用試算表匯出 CSV。');
      value += char;
    }
  }
  if (quoted) throw new Error('CSV 有未關閉的引號。');
  row.push(value);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}
function readProfileCsv(text) {
  const [header, ...rows] = parseCsv(text);
  if (!header || header.length !== FIELDS.length || header.some((field, i) => field.trim() !== FIELDS[i])) throw new Error(`CSV 欄位順序必須為：${FIELDS.join(',')}`);
  if (!rows.length) throw new Error('CSV 沒有使用者資料。');
  const emails = new Set();
  const identities = new Set();
  return rows.map((cells, i) => {
    const fail = (message) => { throw new Error(`第 ${i + 2} 筆：${message}`); };
    if (cells.length !== FIELDS.length) fail('欄位數量錯誤。');
    const record = Object.fromEntries(FIELDS.map((key, index) => [key, cells[index].trim()]));
    const email = record.email.toLowerCase();
    if (email && !/^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(email)) fail('email 格式錯誤。');
    if (email && emails.has(email)) fail('email 重複。');
    if (email) emails.add(email);
    const names = [...new Set(record.participantName.split('|').map((name) => name.trim()).filter(Boolean))];
    if (!names.length) fail('participantName 必填，且須符合 meetup 的 participants。');
    const id = names[0];
    if (id.includes('/') || /^\.\.?$/.test(id) || Buffer.byteLength(id) > 1500) fail('participantName 不能包含 /，也不能是無效文件名稱。');
    if (identities.has(id)) fail('participantName 重複。');
    identities.add(id);
    if (record.profilePhotoUrl) {
      let url; try { url = new URL(record.profilePhotoUrl); } catch { fail('頭像必須為完整 http/https 網址。'); }
      if (!['https:', 'http:'].includes(url.protocol)) fail('頭像必須為 http/https 網址。');
    }
    const data = Object.fromEntries(Object.entries(record).filter(([key, value]) => key !== 'email' && value));
    data.participantName = names;
    if (email) data.email = email;
    return { id, data };
  });
}
function decodeProfileCsv(bytes, encoding = 'auto') {
  if (encoding !== 'auto' && !['utf-8', 'big5', 'utf-16le', 'utf-16be'].includes(encoding)) throw new Error('encoding 必須為 utf-8、big5 或 utf-16le/utf-16be。');
  if (encoding === 'auto') {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = 'utf-16le';
    else if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = 'utf-16be';
    else {
      try { return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'utf-8' }; }
      catch { throw new Error('CSV 不是有效的 UTF-8。若是繁體中文 Excel CSV，請加上 --encoding=big5，或另存為 CSV UTF-8。尚未寫入任何資料。'); }
    }
  }
  try { return { text: new TextDecoder(encoding, { fatal: true }).decode(bytes), encoding }; }
  catch { throw new Error(`CSV 無法以 ${encoding} 解碼，請從試算表重新匯出 CSV UTF-8。`); }
}
module.exports = { parseCsv, readProfileCsv, decodeProfileCsv };
