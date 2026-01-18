const { client } = require('../config/line');
const { db } = require('../config/firebase');
const { getTopFriends, createMeetup } = require('../services/meetup');

// State management: userId -> { step: 'DATE'|'PEOPLE'|'DETAILS', data: {...} }
const userState = {};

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
  if (userMsg === '紀錄' || userMsg === 'record') {
    userState[userId] = { step: 'DATE', data: {} };
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '📅 請輸入日期？\n(可以直接輸入 "今天", "昨天" 或 "YYYY-MM-DD")',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '今天', text: '今天' } },
          { type: 'action', action: { type: 'message', label: '昨天', text: '昨天' } },
          { type: 'action', action: { type: 'message', label: '❌ 取消', text: '取消' } }
        ]
      }
    });
  }

  // 0. RESET COMMAND
  if (userMsg === '取消' || userMsg === 'cancel') {
    delete userState[userId];
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '❌ 已取消操作。',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '紀錄', text: '紀錄' } }
        ]
      }
    });
  }

  // If no state, provide default menu
  if (!state) {
    return client.replyMessage(replyToken, {
      type: 'text',
      text: '想紀錄新的見面嗎？請點選下方按鈕 👇',
      quickReply: {
        items: [
          { type: 'action', action: { type: 'message', label: '紀錄', text: '紀錄' } }
        ]
      }
    });
  }

  // 1. HANDLE DATE INPUT
  if (state.step === 'DATE') {
    let dateStr = userMsg;
    if (userMsg === '今天') dateStr = new Date().toISOString().split('T')[0];
    else if (userMsg === '昨天') {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        dateStr = d.toISOString().split('T')[0];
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
        type: 'action', action: { type: 'message', label: '✅ 完成', text: '完成' }
    });
    // Add "Cancel" button
    quickReplyItems.push({
        type: 'action', action: { type: 'message', label: '❌ 取消', text: '取消' }
    });

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `📅 日期：${dateStr}\n\n👥 跟誰見面？(請點選或輸入名字，可輸入多次)`,
      quickReply: { items: quickReplyItems.slice(0, 13) } // LINE limit is 13 quick replies
    });
  }

  // 2. HANDLE PEOPLE INPUT (LOOP)
  if (state.step === 'PEOPLE') {
    if (userMsg === '完成') {
      if (state.data.participants.length === 0) {
        return client.replyMessage(replyToken, { type: 'text', text: '⚠️ 請至少輸入一位朋友的名字！' });
      }
      state.step = 'DETAILS';
      return client.replyMessage(replyToken, {
        type: 'text',
        text: `👥 已紀錄：${state.data.participants.join(', ')}\n\n📝 做了什麼？(例如：吃瓦城、看電影)`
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
        type: 'action', action: { type: 'message', label: '✅ 完成', text: '完成' }
    });
    // Add "Cancel" button
    quickReplyItems.push({
        type: 'action', action: { type: 'message', label: '❌ 取消', text: '取消' }
    });

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `➕ 已加入：${userMsg}\n還跟誰？(輸入「完成」結束選擇)`,
      quickReply: { items: quickReplyItems.slice(0, 13) }
    });
  }

  // 3. HANDLE DETAILS INPUT & SAVE
  if (state.step === 'DETAILS') {
    state.data.details = userMsg;

    // Save to Firestore
    await createMeetup({
      userId: userId,
      type: "見面",
      participants: state.data.participants,
      details: state.data.details,
      date: state.data.date
    });

    // Clear state
    delete userState[userId];

    return client.replyMessage(replyToken, {
      type: 'text',
      text: `🎉 **紀錄成功！**\n\n📅 日期：${state.data.date}\n👥 人物：${state.data.participants.join(', ')}\n📝 內容：${state.data.details}`
    });
  }
}

module.exports = { handleEvent };
