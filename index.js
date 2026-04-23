const { Telegraf } = require('telegraf');
const axios = require('axios');

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

// Note: conversations won't persist between serverless calls
// For production, use a database like Redis or Vercel KV
const conversations = {};

bot.on('text', async (ctx) => {
  const userId = ctx.from.id.toString();
  const userMessage = ctx.message.text;

  try {
    const response = await axios.post(
      `${process.env.DIFY_API_URL}/chat-messages`,
      {
        inputs: {},
        query: userMessage,
        response_mode: 'blocking',
        conversation_id: conversations[userId] || '',
        user: userId,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.DIFY_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    conversations[userId] = response.data.conversation_id;
    await ctx.reply(response.data.answer);

  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
    await ctx.reply('Sorry, something went wrong. Please try again.');
  }
});

export default async function handler(req, res) {
  if (req.method === 'POST') {
    await bot.handleUpdate(req.body);
    res.status(200).json({ ok: true });
  } else {
    res.status(200).json({ status: 'Bot is running' });
  }
}