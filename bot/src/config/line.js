const line = require('@line/bot-sdk');
require('./env');

const config = {
  channelAccessToken: process.env.LINE_CHANNEL_ACCESS_TOKEN,
  channelSecret: process.env.LINE_CHANNEL_SECRET,
};

const client = new line.Client(config);
const middleware = line.middleware(config);

module.exports = { config, client, middleware };
