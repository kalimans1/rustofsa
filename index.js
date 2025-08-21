import 'dotenv/config';
import express from 'express';
import {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  RESTJSONErrorCodes,
} from 'discord.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Render health check
app.get('/', (req, res) => {
  res.send('Bot is running!');
});

// ===== CONFIG =====
const TOKEN = process.env.DISCORD_TOKEN;
// Birden fazla link virgülle ayır
// örn: IMAGE_URLS=https://a.png,https://b.png,https://c.png
const IMAGE_URLS = (process.env.IMAGE_URLS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const CHANNEL_IDS = (process.env.CHANNEL_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const INTERVAL_MS = Number(process.env.INTERVAL_MS || 60000); // 1 dk default

if (!TOKEN) throw new Error('DISCORD_TOKEN missing');
if (!CHANNEL_IDS.length) throw new Error('CHANNEL_IDS missing');
if (!IMAGE_URLS.length) throw new Error('IMAGE_URLS missing');

// Embed rengi sabit (Discord blurple)
const COLOR = 0x5865f2;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

function buildEmbeds() {
  return IMAGE_URLS.map((url, index) =>
    new EmbedBuilder()
      .setTitle(`Embed #${index + 1}`)
      .setDescription(`Bu embed ${index + 1}. foto linkini içeriyor.`)
      .setColor(COLOR)
      .setImage(url)
  );
}

async function sendOnce() {
  const embeds = buildEmbeds();

  for (let i = 0; i < CHANNEL_IDS.length; i++) {
    const id = CHANNEL_IDS[i];
    try {
      const channel = await client.channels.fetch(id);
      if (!channel || !channel.isTextBased()) continue;

      // 3 farklı embed tek mesaj olarak gönderilecek
      await channel.send({ embeds });
      console.log(`Sent embeds to channel ${id}`);

      if (i < CHANNEL_IDS.length - 1) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    } catch (err) {
      if (err?.code === RESTJSONErrorCodes.MissingPermissions) {
        console.warn(`Missing permissions in channel ${id}`);
      } else {
        console.warn(`Send failed in channel ${id}:`, err?.message || err);
      }
    }
  }
}

let timer = null;

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);
  await sendOnce();
  timer = setInterval(sendOnce, INTERVAL_MS);
});

process.on('SIGINT', () => {
  if (timer) clearInterval(timer);
  client.destroy();
  process.exit(0);
});

client.login(TOKEN);

// Express server (Render için şart)
app.listen(PORT, () => {
  console.log(`Web service running on port ${PORT}`);
});
