const { client } = require('../config/line');
const { db } = require('../config/firebase');
const { getTopFriends, createMeetup } = require('../services/meetup');

// State management: userId -> { step: 'DATE'|'PEOPLE'|'DETAILS', data: {...} }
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

async function handleEvent(event) {
  if (event.type !== 'message' || event.message.type !== 'text') {
    return Promise.resolve(null);
  }

  const userMsg = event.message.text.trim();
  const userId = event.source.userId;
  const replyToken = event.replyToken;

  // Check Admin Authorization
  if (userId !== process.env.ADMIN_ID) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '🚧 施工中 🚧 \n敬請期待！'
    });
  }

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

  // 0. RESET COMMAND
  if (userMsg === '#cancel') {
    delete userState[userId];
    return client.replyMessage(replyToken, {
      type: 'text',
      text: 'Cancelled.',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: 'Record', text: '#record' } }
        ]
      }
    });
  }

  // If no state, provide default menu
  if (!state) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: 'Want to record a new meetup? Please click the button below.',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: 'Record', text: '#record' } }
        ]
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
    await createMeetup({
      type: state.data.type,
      participants: state.data.participants,
      details: state.data.details,
      date: state.data.date
    });

    // Clear state
    delete userState[userId];

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `🎉 **紀錄成功！**\n\n📅 日期：${state.data.date}\n👥 人物：${state.data.participants.join(', ')}\n🍽️ 類別：${state.data.type}\n📝 內容：${state.data.details}`,
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: 'Record', text: '#record' } }
        ]
      }
    });
  }
}

module.exports = { handleEvent };
