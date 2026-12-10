// Generates natural-voice MP3 clips for all words, letters, sentences and game phrases
// with Gemini TTS, and writes the manifest public/js/audio.js.
// Usage: GEMINI_API_KEY=... node scripts/make-audio.mjs     (needs ffmpeg; safe to re-run, skips existing clips)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const MODEL = process.env.TTS_MODEL || "gemini-2.5-flash-preview-tts";
const VOICE = process.env.TTS_VOICE || "Leda";
const GAP_MS = Number(process.env.TTS_GAP_MS || 21000); // free tier: ~3 requests per minute
const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "engiboo-tts-"));

// Same normalisation as audioKey() in public/js/app.js
const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9ąćęłńóśźż' ]/g, " ").replace(/\s+/g, " ").trim();
const slug = (t) => norm(t).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

// ---- collect texts ----
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(pub, "js/words.js"), "utf8"), ctx);
const { ENGIBOO_TOPICS: TOPICS, ENGIBOO_SENTENCES: SENTENCES } = ctx.window;
const appJs = fs.readFileSync(path.join(pub, "js/app.js"), "utf8");

const items = new Map(); // key -> { key, text, file, kind }
const add = (kind, key, text, file) => { if (!items.has(key)) items.set(key, { kind, key, text, file }); };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

for (const t of TOPICS) for (const w of t.words) add("word", "en:" + norm(w.en), cap(w.en) + ".", `audio/en/${slug(w.en)}.mp3`);
for (const l of "abcdefghijklmnopqrstuvwxyz") add("letter", "letter:" + l, l.toUpperCase() + ".", `audio/letters/${l}.mp3`);
for (const list of Object.values(SENTENCES)) for (const s of list) add("sentence", "en:" + norm(s.full), s.full, `audio/en/${slug(s.full)}.mp3`);
const EN_PHRASES = ["Yes!", "Great!", "Well done!", "Super!", "Try again!", "Good try!", "Good job!", "Great job!",
  "Amazing! You are a star!", "Hi there! Let's play!", "Hi there! Ready for a challenge?"];
for (const p of EN_PHRASES) add("phrase", "en:" + norm(p), p, `audio/en/${slug(p)}.mp3`);
const PL = new Set();
for (const m of appJs.matchAll(/sayPl\("([^"]+)"\)/g)) PL.add(m[1]);
for (const m of appJs.matchAll(/sayPl\(k\.level === 1 \? "([^"]+)" : "([^"]+)"\)/g)) { PL.add(m[1]); PL.add(m[2]); }
for (const m of appJs.matchAll(/sayPl\(what === "chat" \? "([^"]+)" : "([^"]+)"\)/g)) { PL.add(m[1]); PL.add(m[2]); }
for (const m of appJs.matchAll(/help: "([^"]+)"/g)) PL.add(m[1]);
for (const p of PL) add("pl", "pl:" + norm(p), p, `audio/pl/${slug(p)}.mp3`);

// ---- TTS ----
// Style direction (not read aloud): lively, warm, clear, real question intonation.
// One style for the whole app – the one used for "The elephant is very big." (chosen by the owner).
const BASE = "Read like a warm, cheerful English teacher talking to a 7-year-old: lively and expressive, very clear pronunciation, natural pace. Statements end with a falling tone; questions clearly rise at the end, full of curiosity.";
const STYLE = {
  word: `${BASE} Read each line separately and say every word fully and clearly.`,
  letter: `${BASE} Read each line separately: say the English name of each letter, clearly and fully.`,
  sentence: `${BASE} Read each line separately.`,
  phrase: `${BASE} Read each line separately.`,
  pl: "Przeczytaj ciepłym, radosnym głosem nauczycielki mówiącej do dziecka: wyraźnie, naturalnym tempem, z żywą intonacją.",
};
let lastCall = 0;
async function tts(text, kind) {
  text = `${STYLE[kind] || STYLE.sentence}\n${text}`;
  let empty = 0;
  for (let attempt = 0; attempt < 8; attempt++) {
    const waitMs = lastCall + GAP_MS - Date.now();
    if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
    lastCall = Date.now();
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY || "" },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
      }),
    });
    const data = await res.json().catch(() => ({}));
    const b64 = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData?.data;
    if (res.ok && b64) return Buffer.from(b64, "base64");
    const msg = data.error?.message || "no audio";
    if (/per day/i.test(msg)) {
      writeManifest();
      console.log("Daily quota reached – run the script again tomorrow (it continues where it stopped).");
      process.exit(0);
    }
    console.error(`  TTS ${res.status}: ${msg.slice(0, 120)}`);
    // An answer without audio uses up daily quota too: give up on this request quickly.
    if (res.status === 400 && /generate text/i.test(msg)) throw new Error("no audio");
    if (res.ok && ++empty >= 2) throw new Error("no audio");
    await new Promise((r) => setTimeout(r, res.status === 429 ? 30000 : 5000));
  }
  throw new Error("TTS failed: " + text.slice(0, 40));
}

const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args]);
function toWav(raw, out) {
  const src = path.join(tmp, "raw.bin");
  fs.writeFileSync(src, raw);
  const isWav = raw.subarray(0, 4).toString() === "RIFF";
  ff(isWav ? ["-i", src, "-ac", "1", "-ar", "24000", out] : ["-f", "s16le", "-ar", "24000", "-ac", "1", "-i", src, out]);
}
function speechSegments(wav) {
  const log = spawnSync("ffmpeg", ["-hide_banner", "-i", wav, "-af", "silencedetect=n=-40dB:d=0.3", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]).toString());
  const silences = [];
  let start = null;
  for (const m of log.matchAll(/silence_(start|end): ([0-9.]+)/g)) {
    if (m[1] === "start") start = Number(m[2]); else { silences.push([start ?? 0, Number(m[2])]); start = null; }
  }
  if (start !== null) silences.push([start, dur]);
  const segs = []; let cur = 0;
  for (const [s, e] of silences) { if (s - cur > 0.12) segs.push([cur, s]); cur = e; }
  if (dur - cur > 0.12) segs.push([cur, dur]);
  return segs;
}
function encode(wav, out, from, to) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const a = Math.max(0, from - 0.06), b = to + 0.12;
  ff(["-i", wav, "-af", `atrim=${a}:${b},asetpts=N/SR/TB,loudnorm=I=-16:TP=-1.5,apad=pad_dur=0.05`, "-ar", "24000", "-ac", "1", "-b:a", "48k", out]);
}

async function single(it) {
  const wav = path.join(tmp, "one.wav");
  toWav(await tts(it.text, it.kind), wav);
  const segs = speechSegments(wav);
  const from = segs.length ? segs[0][0] : 0, to = segs.length ? segs[segs.length - 1][1] : 0.5;
  encode(wav, path.join(pub, it.file), from, to);
}

async function batch(list) {
  const wav = path.join(tmp, "batch.wav");
  toWav(await tts(list.map((x) => x.text).join("\n\n"), list[0].kind), wav);
  const segs = speechSegments(wav);
  if (segs.length !== list.length) return false;
  list.forEach((it, i) => encode(wav, path.join(pub, it.file), segs[i][0], segs[i][1]));
  return true;
}

if (process.env.MANIFEST_ONLY) { writeManifest(); console.log("Manifest written."); process.exit(0); }
const todo = [...items.values()].filter((it) => !fs.existsSync(path.join(pub, it.file)));
console.log(`${items.size} clips, ${todo.length} to generate (model ${MODEL}, voice ${VOICE})`);
const size = { word: 8, letter: 9, phrase: 4, sentence: 4, pl: 1 };
const groups = {};
for (const it of todo) (groups[it.kind] ||= []).push(it);
// Long runs of similar words (e.g. numbers only) make the model answer with text instead of audio,
// so mix words from different topics inside each batch.
if (groups.word) {
  const w = groups.word, half = Math.ceil(w.length / 2), mixed = [];
  for (let i = 0; i < half; i++) { mixed.push(w[i]); if (w[half + i]) mixed.push(w[half + i]); }
  groups.word = mixed;
}
let done = 0;
for (const [kind, list] of Object.entries(groups)) {
  for (let i = 0; i < list.length; i += size[kind]) {
    const chunk = list.slice(i, i + size[kind]);
    try {
      const ok = chunk.length > 1 && (await batch(chunk).catch((e) => { if (e.message === "no audio") return false; throw e; }));
      if (!ok) for (const it of chunk) await single(it).catch((e) => { if (e.message !== "no audio") throw e; console.error("  skipped (no audio):", it.text); });
      done += chunk.length;
      console.log(`[${done}/${todo.length}] ${kind}: ${chunk.map((x) => x.text).join(" | ").slice(0, 90)}${ok ? "" : " (one by one)"}`);
    } catch (e) {
      console.error("FAILED", chunk.map((x) => x.text).join(" | "), e.message);
    }
    writeManifest();
  }
}
writeManifest();
console.log("Done.");

function writeManifest() {
  const map = {};
  for (const it of items.values()) if (fs.existsSync(path.join(pub, it.file))) map[it.key] = it.file;
  fs.writeFileSync(path.join(pub, "js/audio.js"),
    `// Generated by scripts/make-audio.mjs – natural voice clips (Gemini TTS, voice ${VOICE}).\nwindow.ENGIBOO_AUDIO = ${JSON.stringify(map, null, 0)};\n`);
}
