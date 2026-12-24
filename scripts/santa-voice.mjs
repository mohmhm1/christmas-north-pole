// Records Santa's lines once with ElevenLabs into voice/*.mp3, so visitors never call the API.
//   ELEVENLABS_API_KEY=… node scripts/santa-voice.mjs [line …]
import fs from 'node:fs'; import { LINES } from '../world/lines.js';
const KEY = process.env.ELEVENLABS_API_KEY, VOICE = process.env.SANTA_VOICE || 'pqHfZKP75CvOlQylNhV4'; if (!KEY) throw new Error('ELEVENLABS_API_KEY missing');
fs.mkdirSync(new URL('../voice/', import.meta.url), { recursive: true });
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LINES)) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_96`, { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: LINES[id].say, model_id: 'eleven_v3', voice_settings: { stability: .5, similarity_boost: .8 } }) });
  if (!r.ok) { console.log(id, 'FAILED', r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  fs.writeFileSync(new URL(`../voice/${id}.mp3`, import.meta.url), Buffer.from(await r.arrayBuffer())); console.log(id, 'ok');
}
