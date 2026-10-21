const { client } = require('../config/line');
const {
  getTopFriends,
  createMeetup,
  getRecentMeetups,
  meetupExists,
  addPhotoToMeetup,
  removePhotosFromMeetup,
  deleteMeetup
} = require('../services/meetup');
const { saveLineImage, deleteLinePhoto } = require('../services/photo');

// State management: userId -> { step: 'DATE'|'PEOPLE'|'TYPE'|'DETAILS'|'PHOTOS', data: {...} }
const userState = {};
const DEFAULT_TIME_ZONE = process.env.TIME_ZONE || 'Asia/Taipei';

function formatDateInTimeZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function getDateStrInTimeZone(offsetDays = 0, timeZone = DEFAULT_TIME_ZONE) {
  const now = new Date();
  const todayStr = formatDateInTimeZone(now, timeZone);
  const [y, m, d] = todayStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  utcDate.setUTCDate(utcDate.getUTCDate() + offsetDays);
  return formatDateInTimeZone(utcDate, timeZone);
}

function truncateLabel(value, maxLength = 20) {
  const text = String(value || '').trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function getMeetupLabel(meetup) {
  const participants = (meetup.participants || [])
    .slice(0, 2)
    .join(',');
  return truncateLabel(`${meetup.date || 'No date'} ${meetup.type || ''} ${participants}`);
}

function normalizeMeetupId(value) {
  return String(value || '')
    .trim()
    .replace(/^[<〈《＜]\s*/, '')
    .replace(/\s*[>〉》＞]$/, '')
    .trim();
}

function looksLikeFirestoreAutoId(value) {
  return /^[A-Za-z0-9]{20}$/.test(value);
}

function startPhotoAttachment(userId, meetupId, replyToken) {
  userState[userId] = {
    step: 'PHOTOS',
    data: {
      meetupId,
      photos: [],
      attachingExistingMeetup: true
    }
  };

  return client.replyMessage(replyToken, {
    type: 'text',
    text: `請傳要新增到既有 meetup 的照片。\nMeetup ID: ${meetupId}\n完成後按「完成」。`,
    quickReply: {
      items: [
        { type: 'action', action: { type: 'message', label: '完成', text: '#done' } },
        { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
      ]
    }
  });
}

function getMainQuickReplyItems() {
  return [
    { type: 'action', action: { type: 'message', label: 'Record', text: '#record' } },
    { type: 'action', action: { type: 'message', label: 'Add Photo', text: '#photo' } }
  ];
}

async function deletePhotos(photos = []) {
  await Promise.allSettled(photos.map((photo) => deleteLinePhoto(photo)));
}

async function cancelPhotoStep(state) {
  const meetupId = state?.data?.meetupId;
  const photos = state?.data?.photos || [];

  if (!meetupId || state?.step !== 'PHOTOS') {
    return 'Cancelled.';
  }

  if (state.data.attachingExistingMeetup) {
    await removePhotosFromMeetup(meetupId, photos);
    await deletePhotos(photos);
    return `已取消本次新增照片，已回滾 ${photos.length} 張照片。\nMeetup ID: ${meetupId}`;
  }

  await deletePhotos(photos);
  await deleteMeetup(meetupId);
  return `已取消並刪除這筆 meetup。\nMeetup ID: ${meetupId}`;
}

async function replyWithRecentMeetups(replyToken) {
  const meetups = await getRecentMeetups(10);

  if (meetups.length === 0) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '目前沒有可新增照片的 meetup。',
      quickReply: { items: getMainQuickReplyItems() }
    });
  }

  return client.replyMessage(replyToken, {
    type: 'text',
    text: '請選擇要新增照片的 meetup，或輸入「#photo Meetup ID」（不用輸入尖括號）。',
    quickReply: {
      items: [
        ...meetups.map((meetup) => ({
          type: 'action',
          action: {
            type: 'message',
            label: getMeetupLabel(meetup),
            text: `#photo:${meetup.id}`
          }
        })),
        { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
      ].slice(0, 13)
    }
  });
}

async function handleEvent(event) {
  if (event.type !== 'message') {
    return Promise.resolve(null);
  }

  const userId = event.source.userId;
  const replyToken = event.replyToken;

  // Check Admin Authorization
  if (userId !== process.env.ADMIN_ID) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '🚧 施工中 🚧 \n敬請期待！'
    });
  }

  if (event.message.type === 'image') {
    const state = userState[userId];

    if (state?.step === 'PHOTOS' && state.data.meetupId) {
      const photo = await saveLineImage({
        messageId: event.message.id,
        userId
      });

      await addPhotoToMeetup(state.data.meetupId, photo);
      state.data.photos.push(photo);

      return client.replyMessage(replyToken, {
        type: 'text',
        text: `照片已加到這次 meetup。\n目前 ${state.data.photos.length} 張。`,
        quickReply: {
          items: [
            { type: 'action', action: { type: 'message', label: '完成', text: '#done' } },
            { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
          ]
        }
      });
    }

    return client.replyMessage(replyToken, {
      type: 'text',
      text: '這張照片沒有儲存。請先使用 #record 建立 meetup，或用 #photo 選擇既有 meetup，再在照片步驟傳送圖片。',
      quickReply: {
        items: getMainQuickReplyItems()
      }
    });
  }

  if (event.message.type !== 'text') {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '目前只支援文字與圖片訊息。'
    });
  }

  const userMsg = event.message.text.trim();

  // --- STATE MACHINE LOGIC ---
  const state = userState[userId];


  // 0. START COMMAND
  if (userMsg === '#record') {
    userState[userId] = { step: 'DATE', data: {} };
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '📅 請輸入日期？\n(可以直接輸入 "YYYY-MM-DD")',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: 'Today', text: '#today' } },
          { type: 'action', action: { type: 'message', label: 'Yesterday', text: '#yesterday' } },
          { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
        ]
      }
    });
  }

  if (userMsg === '#photo' || userMsg === '#addphoto') {
    return replyWithRecentMeetups(replyToken);
  }

  if (userMsg.startsWith('#photo:') || userMsg.startsWith('#photo ')) {
    const rawMeetupId = userMsg.startsWith('#photo:')
      ? userMsg.slice('#photo:'.length).trim()
      : userMsg.slice('#photo '.length).trim();
    const meetupId = normalizeMeetupId(rawMeetupId);

    if (!meetupId) {
      return replyWithRecentMeetups(replyToken);
    }

    if (meetupId.includes('/') || !(await meetupExists(meetupId))) {
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `找不到 Meetup ID：${meetupId}\n請確認 ID 後輸入「#photo Meetup ID」（不用輸入尖括號）。`,
        quickReply: { items: getMainQuickReplyItems() }
      });
    }

    return startPhotoAttachment(userId, meetupId, replyToken);
  }

  // 0. RESET COMMAND
  if (userMsg === '#cancel') {
    const cancelText = await cancelPhotoStep(state);

    delete userState[userId];
    return client.replyMessage(replyToken, {
      type: 'text',
      text: cancelText,
      quickReply: {
        items: getMainQuickReplyItems()
      }
    });
  }

  // A Firestore-generated document ID can be pasted directly to start adding photos.
  if (!state && looksLikeFirestoreAutoId(userMsg)) {
    if (await meetupExists(userMsg)) {
      return startPhotoAttachment(userId, userMsg, replyToken);
    }

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `找不到 Meetup ID：${userMsg}\n請確認是否複製完整。`,
      quickReply: { items: getMainQuickReplyItems() }
    });
  }

  // If no state, provide default menu
  if (!state) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: 'Want to record a new meetup? Please click the button below.',
      quickReply: {
        items: getMainQuickReplyItems()
      }
    });
  }

  // 1. HANDLE DATE INPUT
  if (state.step === 'DATE') {
    let dateStr = userMsg;
    if (userMsg === '#today') dateStr = getDateStrInTimeZone(0);
    else if (userMsg === '#yesterday') {
        dateStr = getDateStrInTimeZone(-1);
    }
    
    // Validate Date (simple regex)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return client.replyMessage(replyToken, { type: 'text', text: '⚠️ 格式錯誤。請輸入 YYYY-MM-DD (例如 2024-01-18) 或使用 Quick Reply。' });
    }

    state.data.date = dateStr;
    state.data.participants = [];
    state.step = 'PEOPLE';

    const topFriends = await getTopFriends();
    const quickReplyItems = topFriends.map(name => ({
      type: 'action', action: { type: 'message', label: name, text: name }
    }));
    // Add "Done" button at the beginning or end
    quickReplyItems.unshift({
        type: 'action', action: { type: 'message', label: 'Finish', text: '#finish' }
    });
    // Add "Cancel" button
    quickReplyItems.push({
        type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' }
    });

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `📅 日期：${dateStr}\n\n👥 跟誰見面？(請點選或輸入名字，可輸入多次)`,
      quickReply: { items: quickReplyItems.slice(0, 13) } // LINE limit is 13 quick replies
    });
  }

  // 2. HANDLE PEOPLE INPUT (LOOP)
  if (state.step === 'PEOPLE') {
    if (userMsg === '#finish') {
      if (state.data.participants.length === 0) {
        return client.replyMessage(replyToken, { type: 'text', text: '⚠️ 請至少輸入一位朋友的名字！' });
      }
      state.step = 'TYPE';
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `👥 已紀錄：${state.data.participants.join(', ')}\n\n🍽️ 是哪一餐？`,
        quickReply: {
          items: [
            { type: 'action', action: { type: 'message', label: '早餐', text: '早餐' } },
            { type: 'action', action: { type: 'message', label: '午餐', text: '午餐' } },
            { type: 'action', action: { type: 'message', label: '咖啡廳', text: '咖啡廳' } },
            { type: 'action', action: { type: 'message', label: '晚餐', text: '晚餐' } },
            { type: 'action', action: { type: 'message', label: '宵夜', text: '宵夜' } },
            { type: 'action', action: { type: 'message', label: '住宿舍', text: '住宿舍' } },
            { type: 'action', action: { type: 'message', label: '其他', text: '其他' } },
            { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
          ]
        }
      });
    }

    // Add person
    if (!state.data.participants.includes(userMsg)) {
        state.data.participants.push(userMsg);
    }
    
    // Ask for more
    const topFriends = await getTopFriends(userId);
    const remainingFriends = topFriends.filter(n => !state.data.participants.includes(n));
    
    const quickReplyItems = remainingFriends.map(name => ({
      type: 'action', action: { type: 'message', label: name, text: name }
    }));
    quickReplyItems.unshift({
        type: 'action', action: { type: 'message', label: 'Finish', text: '#finish' }
    });
    // Add "Cancel" button
    quickReplyItems.push({
        type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' }
    });

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `➕ 已加入：${userMsg}\n還跟誰？(輸入「完成」結束選擇)`,
      quickReply: { items: quickReplyItems.slice(0, 13) }
    });
  }

  // 3. HANDLE TYPE INPUT
  if (state.step === 'TYPE') {
    state.data.type = userMsg;
    state.step = 'DETAILS';
    return client.replyMessage(replyToken, {
      type: 'text',
      text: `🍽️ 類別：${state.data.type}\n\n📝 做了什麼？(例如：吃海底撈、看電影)\n\n如不需要可按「略過」直接完成。`,
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '略過', text: '#skip' } },
          { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
        ]
      }
    });
  }

  // 4. HANDLE DETAILS INPUT & SAVE
  if (state.step === 'DETAILS') {
    if (userMsg === '#skip') state.data.details = '';
    else state.data.details = userMsg;

    // Save to Firestore
    const meetupRef = await createMeetup({
      type: state.data.type,
      participants: state.data.participants,
      details: state.data.details,
      date: state.data.date
    });

    state.data.meetupId = meetupRef.id;
    state.data.photos = [];
    state.step = 'PHOTOS';

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `文字資料已紀錄。\n\n📅 日期：${state.data.date}\n👥 人物：${state.data.participants.join(', ')}\n🍽️ 類別：${state.data.type}\n📝 內容：${state.data.details || '略過'}\n\n現在可以傳照片；沒有照片就按「完成」。`,
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '完成', text: '#done' } },
          { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
        ]
      }
    });
  }

  // 5. HANDLE PHOTO ATTACHMENT FINISH
  if (state.step === 'PHOTOS') {
    if (userMsg === '#done' || userMsg === '#skip' || userMsg === '完成') {
      const photoCount = state.data.photos?.length || 0;
      const meetupId = state.data.meetupId;

      delete userState[userId];

      return client.replyMessage(replyToken, {
        type: 'text',
        text: `${state.data.attachingExistingMeetup ? '照片新增完成！' : '紀錄完成！'}\nMeetup ID: ${meetupId}\n本次新增照片：${photoCount} 張`,
        quickReply: {
          items: getMainQuickReplyItems()
        }
      });
    }

    return client.replyMessage(replyToken, {
      type: 'text',
      text: '請直接傳照片，或按「完成」結束這次紀錄。',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '完成', text: '#done' } },
          { type: 'action', action: { type: 'message', label: 'Cancel', text: '#cancel' } }
        ]
      }
    });
  }
}

module.exports = { handleEvent };
