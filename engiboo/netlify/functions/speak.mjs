// POST /api/speak  { token, text, level }  ->  audio/wav
// Natural, expressive voice for Boo's chat replies (Gemini TTS). Only for Plus / Rodzina subscribers.
import { PLANS, json, readJson, verifyToken, rateLimited } from "../lib/engiboo.mjs";

const MODELS = (process.env.TTS_MODELS || "gemini-2.5-flash-preview-tts").split(",").map((s) => s.trim()).filter(Boolean);
const VOICE = process.env.TTS_VOICE || "Leda";

const STYLE = {
  1: "Read like a warm, cheerful English teacher talking to a 5-year-old: lively and expressive, very clear pronunciation, a little slower than usual. Statements end with a falling tone; questions clearly rise at the end, full of curiosity.",
  2: "Read like a warm, cheerful English teacher talking to a 7-year-old: lively and expressive, very clear pronunciation, natural pace. Statements end with a falling tone; questions clearly rise at the end, full of curiosity.",
};

// Gemini returns raw 16-bit PCM (24 kHz mono); browsers need a WAV header.
function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await readJson(req);
  const access = verifyToken(body.token);
  if (!access || !PLANS[access.plan].bot) return json({ error: "Brak dostępu." }, 401);
  if (rateLimited(`speak:${access.customerId}`, 60, 10 * 60_000)) return json({ error: "Za dużo." }, 429);

  // English only: drop Polish hints in brackets and emoji.
  const text = String(body.text || "")
    .replace(/\([^)]*\)|\[[^\]]*\]/g, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\s+/g, " ").trim().slice(0, 300);
  if (!text) return json({ error: "Brak tekstu." }, 400);
  const prompt = `${STYLE[body.level === 1 ? 1 : 2]}\n${text}`;

  for (const model of MODELS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY || "" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
        }),
      });
      const data = await res.json().catch(() => ({}));
      const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
      if (!res.ok || !part) { console.error(`speak ${model}:`, res.status, data.error?.message?.slice(0, 120)); continue; }
      let audio = Buffer.from(part.inlineData.data, "base64");
      if (audio.subarray(0, 4).toString() !== "RIFF") {
        const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || "")?.[1] || 24000);
        audio = wav(audio, rate);
      }
      return new Response(audio, { headers: { "content-type": "audio/wav", "cache-control": "private, max-age=86400" } });
    } catch (e) {
      console.error(`speak ${model} failed:`, e.message);
    }
  }
  return json({ error: "Głos chwilowo niedostępny." }, 503);
};

export const config = { path: "/api/speak" };
