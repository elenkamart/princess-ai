/* Engiboo kids zone: profiles, topics, 4 games, chat with Boo, parent area. No build step. */
(() => {
  "use strict";
  const TOPICS = window.ENGIBOO_TOPICS;
  const IDEAS = window.ENGIBOO_CHAT_IDEAS;
  const SENTENCES = window.ENGIBOO_SENTENCES || {};
  const AUDIO = window.ENGIBOO_AUDIO || {};
  const $ = (sel, el = document) => el.querySelector(sel);
  const root = $("#screen");
  const STORE_KEY = "engiboo:v1";
  const AVATARS = ["🐱", "🐶", "🐰", "🦊", "🐼", "🦄"];
  const AVATAR_BG = ["#e8f0fd", "#fff3dc", "#dcf7f3", "#fde4ec", "#efe8fc", "#e6f6e0"];

  // ---------- storage ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
  }
  const state = Object.assign({ kids: [], kidId: null, access: null, login: null, voice: { name: null, rate: 1 } }, load());
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ kids: state.kids, kidId: state.kidId, access: state.access, login: state.login, voice: state.voice })); } catch { /* private mode */ }
  }
  const kid = () => state.kids.find((k) => k.id === state.kidId) || null;
  const plan = () => state.access?.plan || null;
  const hasBot = () => !!state.access?.bot;
  const maxKids = () => state.access?.kids || 1;
  const topicUnlocked = (t) => t.free || !!plan();
  // Both levels practise all words; Odkrywca (7–10) also works with sentences and grammar.
  const wordsFor = (t) => t.words;

  // ---------- helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickN = (a, n) => shuffle(a).slice(0, n);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function pic(w) {
    if (w.c) return "";
    if (w.n) return `<div class="pic" aria-hidden="true"><span class="num">${w.n}</span>${w.n <= 10 ? `<span class="dots">${"<i></i>".repeat(w.n)}</span>` : ""}</div>`;
    return `<div class="pic" aria-hidden="true">${w.e}</div>`;
  }

  // Colour words: the whole card takes the colour, text gets a readable contrast colour.
  function ink(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#1c2541" : "#ffffff";
  }
  const cc = (w, extra = "") => w.c ? ` style="background:${w.c};color:${ink(w.c)};${extra}" data-colour="${w.en}"` : (extra ? ` style="${extra}"` : "");

  function boo(mood = "happy") {
    const mouth = mood === "wow"
      ? '<ellipse cx="200" cy="248" rx="20" ry="16" fill="#1c2541"/>'
      : mood === "think" ? '<path d="M180 248 L220 244" stroke="#1c2541" stroke-width="8" stroke-linecap="round"/>'
      : '<path d="M176 238 Q200 266 224 238" stroke="#1c2541" stroke-width="8" stroke-linecap="round" fill="none"/>';
    return `<svg viewBox="40 50 330 330" aria-hidden="true">
      <path d="M160 104 C150 70 128 58 112 62 C118 84 134 100 160 112 Z" fill="#14b8a6"/>
      <path d="M232 100 C246 66 270 56 288 62 C280 86 262 102 236 110 Z" fill="#14b8a6"/>
      <path d="M200 92 C292 92 330 160 330 238 C330 316 276 360 200 360 C124 360 70 316 70 238 C70 160 108 92 200 92 Z" fill="#2f6fe0"/>
      <ellipse cx="200" cy="282" rx="82" ry="64" fill="#e8f0fd"/>
      <circle cx="160" cy="196" r="30" fill="#fff"/><circle cx="240" cy="196" r="30" fill="#fff"/>
      <circle cx="166" cy="200" r="14" fill="#1c2541"/><circle cx="246" cy="200" r="14" fill="#1c2541"/>
      <circle cx="171" cy="194" r="5" fill="#fff"/><circle cx="251" cy="194" r="5" fill="#fff"/>
      <ellipse cx="128" cy="240" rx="16" ry="10" fill="#f59e0b" opacity=".75"/><ellipse cx="272" cy="240" rx="16" ry="10" fill="#f59e0b" opacity=".75"/>
      ${mouth}</svg>`;
  }

  // ---------- speech ----------
  const synth = window.speechSynthesis;
  let voices = [];
  function loadVoices() { voices = synth ? synth.getVoices() : []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
  function voiceFor(lang) {
    const base = lang.slice(0, 2);
    const ok = voices.filter((v) => v.lang?.replace("_", "-").startsWith(base));
    const chosen = base === "en" && state.voice?.name && ok.find((v) => v.name === state.voice.name);
    if (chosen) return chosen;
    const score = (v) => (v.lang?.replace("_", "-") === lang ? 4 : 0)
      + (/natural|neural|online|enhanced|premium/i.test(v.name) ? 8 : 0)
      + (/google/i.test(v.name) ? 3 : 0)
      + (/female|libby|sonia|maisie|serena|kate|samantha|karen|zofia|ewa|paulina|agnieszka/i.test(v.name) ? 2 : 0);
    return ok.sort((x, y) => score(y) - score(x))[0] || null;
  }
  // Device voice (fallback). Each sentence is spoken separately so pauses are natural;
  // questions get a higher pitch so they don't sound like statements.
  function ttsSpeak(text, lang, rate) {
    if (!synth || !text) return Promise.resolve();
    synth.cancel();
    const id = speechId;
    const parts = String(text).match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) || [text];
    const one = (t) => new Promise((resolve) => {
      if (id !== speechId) return resolve();
      const u = new SpeechSynthesisUtterance(t);
      const question = /\?\s*$/.test(t), exclaim = /!\s*$/.test(t);
      u.lang = lang;
      u.rate = Math.min(1.2, rate * (state.voice?.rate || 1) * (question ? 0.95 : 1));
      u.pitch = question ? 1.3 : exclaim ? 1.15 : 1.0;
      const v = voiceFor(lang); if (v) { try { u.voice = v; } catch { /* keep default voice */ } }
      u.onend = u.onerror = () => resolve();
      synth.speak(u);
      setTimeout(resolve, Math.min(8000, 1500 + 110 * t.length));
    });
    return parts.reduce((p, t, i) => p.then(() => (i ? wait(120) : null)).then(() => one(t)), Promise.resolve());
  }
  // Recorded voice clips (natural voice) with the browser voice as a fallback.
  const audioKey = (text, lang) => (lang.startsWith("pl") ? "pl:" : "en:") +
    String(text).toLowerCase().replace(/[^a-z0-9ąćęłńóśźż' ]/g, " ").replace(/\s+/g, " ").trim();
  let clip = null, speechId = 0;
  function stopAll() { speechId++; synth?.cancel(); if (clip) { clip.pause(); clip = null; } }
  function playClip(src, id) {
    return new Promise((resolve) => {
      if (id !== speechId) return resolve(true);
      const a = new Audio(src); clip = a;
      const done = (ok) => { if (clip === a) clip = null; resolve(ok); };
      a.onended = () => done(true); a.onerror = () => done(false);
      a.play().catch(() => done(false));
      setTimeout(() => done(true), 12000);
    });
  }
  async function speak(text, lang = "en-GB", rate = 0.85) {
    stopAll(); const id = speechId;
    const src = AUDIO[audioKey(text, lang)];
    if (src && (await playClip(src, id))) return;
    if (id === speechId) return ttsSpeak(text, lang, rate);
  }
  const LETTER_NAMES = { a: "ay", b: "bee", c: "see", d: "dee", e: "ee", f: "eff", g: "gee", h: "aitch", i: "eye", j: "jay", k: "kay", l: "ell", m: "em", n: "en", o: "oh", p: "pee", q: "cue", r: "ar", s: "ess", t: "tee", u: "you", v: "vee", w: "double you", x: "ex", y: "why", z: "zed" };
  async function speakLetter(l) {
    stopAll(); const id = speechId;
    const src = AUDIO["letter:" + l];
    if (src && (await playClip(src, id))) return;
    if (id === speechId) return ttsSpeak(LETTER_NAMES[l] || l, "en-GB", 0.8);
  }
  const sayPl = (t) => speak(t, "pl-PL", 1);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  function listen(lang = "en-US") {
    return new Promise((resolve) => {
      // Resolves { alts: [...transcripts], error: null | "no-speech" | "not-allowed" | ... }
      if (!Recognition) return resolve({ alts: [], error: "unsupported" });
      const r = new Recognition();
      r.lang = lang; r.interimResults = false; r.maxAlternatives = 5;
      let done = false;
      const finish = (alts, error) => { if (!done) { done = true; resolve({ alts, error }); } };
      r.onresult = (e) => finish(Array.from(e.results[0]).map((a) => a.transcript).filter((x) => x.trim()), null);
      r.onerror = (e) => finish([], e.error || "error");
      r.onend = () => finish([], "no-speech");
      try { r.start(); } catch { finish([], "error"); }
      setTimeout(() => { try { r.stop(); } catch { /* */ } }, 7000);
    });
  }
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z ]/g, "").trim();
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function heardMatches(alts, target) {
    const t = norm(target);
    if (t.includes(" ")) {
      // Sentence: at least 70% of the words must be heard (small mistakes allowed).
      const tw = t.split(" ");
      return alts.some((alt) => {
        const hw = norm(alt).split(" ");
        const hit = tw.filter((w) => hw.some((h) => h === w || (w.length > 3 && lev(h, w) <= 1))).length;
        return hit / tw.length >= 0.7;
      });
    }
    return alts.some((alt) => norm(alt).split(" ").some((w) => w === t || (t.length > 3 && lev(w, t) <= 1)) || norm(alt) === t);
  }

  // ---------- API ----------
  async function api(path, body) {
    const res = await fetch(path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {});
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || "Błąd połączenia."), { status: res.status });
    return data;
  }
  function tokenExpiry(token) {
    try { return JSON.parse(atob(token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"))).e * 1000; } catch { return 0; }
  }
  async function refreshAccess() {
    if (!state.login) return;
    if (state.access && tokenExpiry(state.access.token) - Date.now() > 86400000) return;
    try {
      const a = await api("/api/login", state.login);
      state.access = a; save();
    } catch (e) {
      if (e.status === 402 || e.status === 401) { state.access = null; save(); }
    }
  }

  // ---------- stars ----------
  function addStars(topicId, game, stars) {
    const k = kid(); if (!k) return;
    k.stars = k.stars || {};
    k.stars[topicId] = k.stars[topicId] || {};
    k.stars[topicId][game] = Math.max(k.stars[topicId][game] || 0, stars);
    save();
  }
  const topicStars = (k, id) => Object.values(k?.stars?.[id] || {}).reduce((a, b) => a + b, 0);
  const totalStars = (k) => TOPICS.reduce((s, t) => s + topicStars(k, t.id), 0);

  // ---------- top bar ----------
  function bar(back) {
    const k = kid();
    $("#bar").innerHTML = `
      <a class="wordmark" href="./" aria-label="Engiboo – strona główna">Engi<span>boo</span></a>
      <div class="right">
        ${back ? `<button class="icon-btn" id="back" aria-label="Wróć">⬅️</button>` : ""}
        ${k ? `<button class="pill" id="who" aria-label="Zmień profil">${AVATARS[k.avatar]} ${esc(k.name)} · ⭐ ${totalStars(k)}</button>` : ""}
        <button class="icon-btn" id="parents" aria-label="Dla rodziców">👪</button>
      </div>`;
    if (back) $("#back").onclick = back;
    if (k) $("#who").onclick = () => { stopAll(); showProfiles(); };
    $("#parents").onclick = () => parentGate(showParent);
  }

  function render(html, back) {
    stopAll();
    bar(back);
    root.innerHTML = html;
    window.scrollTo(0, 0);
  }

  // ---------- parent gate ----------
  function parentGate(onPass) {
    const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
    const words = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć"];
    const bg = document.createElement("div");
    bg.className = "modal-bg";
    bg.innerHTML = `<form class="modal" role="dialog" aria-modal="true" aria-labelledby="pg-t">
      <h2 id="pg-t">Tylko dla rodziców</h2>
      <p class="sub">Wpisz wynik cyframi: <strong>${words[a]} razy ${words[b]}</strong></p>
      <input type="number" inputmode="numeric" autocomplete="off" aria-label="Wynik" required>
      <p class="error" hidden>To nie ten wynik. Spróbuj jeszcze raz.</p>
      <div class="form-actions"><button class="btn btn-primary" type="submit">Dalej</button><button class="btn btn-ghost" type="button" data-x>Anuluj</button></div>
    </form>`;
    document.body.appendChild(bg);
    const input = $("input", bg); input.focus();
    const close = () => bg.remove();
    $("[data-x]", bg).onclick = close;
    bg.addEventListener("click", (e) => { if (e.target === bg) close(); });
    $("form", bg).onsubmit = (e) => {
      e.preventDefault();
      if (Number(input.value) === a * b) { close(); onPass(); }
      else { $(".error", bg).hidden = false; input.value = ""; input.focus(); }
    };
  }

  // ---------- profiles ----------
  function showProfiles() {
    if (!state.kids.length) return showNewKid();
    const canAdd = state.kids.length < maxKids();
    render(`
      <h1>Kto dziś gra?</h1>
      <p class="sub">Who is playing today?</p>
      <div class="kids">
        ${state.kids.map((k) => `<button class="tile" data-kid="${k.id}">
            <span class="avatar" style="background:${AVATAR_BG[k.avatar]}">${AVATARS[k.avatar]}</span>
            ${esc(k.name)}<span class="stars">⭐ ${totalStars(k)}</span></button>`).join("")}
        ${canAdd ? `<button class="tile" id="addkid"><span class="big">➕</span>Dodaj dziecko</button>` : ""}
      </div>
      ${!canAdd && maxKids() < 3 ? `<p class="note">Więcej profili dzieci (do 3) jest w pakiecie Rodzina.</p>` : ""}`);
    root.querySelectorAll("[data-kid]").forEach((b) => b.onclick = () => { state.kidId = b.dataset.kid; save(); showHome(); });
    const add = $("#addkid"); if (add) add.onclick = () => parentGate(showNewKid);
  }

  function showNewKid() {
    let avatar = 0, level = 0;
    render(`
      <h1>Nowy profil</h1>
      <p class="sub">Wypełnia rodzic. Wystarczy imię lub pseudonim – profil zostaje tylko na tym urządzeniu.</p>
      <form class="form-card" id="kidform">
        <label for="kname">Imię lub pseudonim dziecka</label>
        <input id="kname" type="text" maxlength="16" autocomplete="off" required>
        <label>Wybierz zwierzaka</label>
        <div class="choices" id="av">${AVATARS.map((a, i) => `<button type="button" class="choice emoji" aria-pressed="${i === 0}" data-i="${i}" aria-label="${a}">${a}</button>`).join("")}</div>
        <label>Poziom</label>
        <div class="choices" id="lv">
          <button type="button" class="choice" data-l="1" aria-pressed="false">🐣 Maluch<small>4–6 lat, bez czytania</small></button>
          <button type="button" class="choice" data-l="2" aria-pressed="false">🚀 Odkrywca<small>7–10 lat, z czytaniem</small></button>
        </div>
        <p class="error" id="kerr" hidden>Wpisz imię i wybierz poziom.</p>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">Zaczynamy!</button>
          ${state.kids.length ? `<button class="btn btn-ghost" type="button" id="kcancel">Anuluj</button>` : ""}
        </div>
      </form>`, state.kids.length ? showProfiles : null);
    root.querySelectorAll("#av .choice").forEach((b) => b.onclick = () => {
      avatar = Number(b.dataset.i);
      root.querySelectorAll("#av .choice").forEach((x) => x.setAttribute("aria-pressed", x === b));
    });
    root.querySelectorAll("#lv .choice").forEach((b) => b.onclick = () => {
      level = Number(b.dataset.l);
      root.querySelectorAll("#lv .choice").forEach((x) => x.setAttribute("aria-pressed", x === b));
    });
    const c = $("#kcancel"); if (c) c.onclick = showProfiles;
    $("#kidform").onsubmit = (e) => {
      e.preventDefault();
      const name = $("#kname").value.trim();
      if (!name || !level) { $("#kerr").hidden = false; return; }
      const k = { id: Math.random().toString(36).slice(2, 10), name, avatar, level, stars: {} };
      state.kids.push(k); state.kidId = k.id; save();
      showHome();
    };
  }

  // ---------- home ----------
  function showHome() {
    const k = kid(); if (!k) return showProfiles();
    render(`
      <div class="hello">
        <div class="boo-mini">${boo()}</div>
        <div class="say">${k.level === 1 ? `Hi, ${esc(k.name)}! Let's play!` : `Hi, ${esc(k.name)}! Ready for a challenge?`}<small>${k.level === 1 ? "Cześć! Wybierz temat." : "Cześć! Wybierz temat – czekają nowe słowa."}</small></div>
      </div>
      <p class="level-badge">${k.level === 1 ? "🐣 Poziom: Maluch · 4–6 lat · słówka, obrazki i słuchanie" : "🚀 Poziom: Odkrywca · 7–10 lat · zdania, gramatyka, czytanie i mówienie"}</p>
      <div class="grid">
        <button class="tile wide" id="chatTile">
          <div class="boo-mini">${boo("wow")}</div>
          <div><div class="t">Porozmawiaj z Boo ${hasBot() ? "" : "🔒"}</div><div class="en">Talk to Boo in English!</div></div>
        </button>
        ${TOPICS.map((t) => `<button class="tile ${topicUnlocked(t) ? "" : "locked"}" data-t="${t.id}">
            ${topicUnlocked(t) ? "" : '<span class="lock" aria-label="zablokowane">🔒</span>'}
            <span class="big">${t.icon}</span>${t.pl}<span class="en">${t.en} · ${k.level === 2 ? `${(SENTENCES[t.id] || []).length} zdań` : `${wordsFor(t).length} słów`}</span>
            <span class="stars">${"⭐".repeat(Math.min(5, Math.ceil(topicStars(k, t.id) / 2))) || "&nbsp;"}</span></button>`).join("")}
      </div>
      ${plan() ? "" : `<p class="note" style="margin-top:20px">Zwierzęta i Kolory są za darmo. Pozostałe tematy i rozmowy z Boo odblokujesz w pakiecie – poproś rodzica (👪).</p>`}`);
    speak(k.level === 1 ? "Hi there! Let's play!" : "Hi there! Ready for a challenge?");
    $("#chatTile").onclick = () => hasBot() ? showChat("free") : showLocked("chat");
    root.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => {
      const t = TOPICS.find((x) => x.id === b.dataset.t);
      topicUnlocked(t) ? showTopic(t) : showLocked("topic");
    });
  }

  function showLocked(what) {
    render(`
      <div class="result">
        <div class="boo-mini">${boo("think")}</div>
        <h1>${what === "chat" ? "Boo chce z Tobą porozmawiać!" : "Ten temat jest zamknięty"}</h1>
        <p class="sub">${what === "chat" ? "Rozmowy z Boo są w pakietach Plus i Rodzina." : "Wszystkie tematy są w każdym pakiecie Engiboo."} Poproś rodzica o odblokowanie.</p>
        <div class="form-actions" style="justify-content:center">
          <button class="btn btn-primary" id="askParent">👪 Dla rodzica: zobacz pakiety</button>
          <button class="btn btn-ghost" id="goBack">Wróć do gier</button>
        </div>
      </div>`, showHome);
    sayPl(what === "chat" ? "Poproś rodzica, żeby odblokował rozmowy z Boo." : "Poproś rodzica, żeby odblokował ten temat.");
    $("#askParent").onclick = () => parentGate(() => { location.href = "./#pakiety"; });
    $("#goBack").onclick = showHome;
  }

  // ---------- topic: choose a game ----------
  // lv: which levels see the game. Maluch (1) = words with pictures; Odkrywca (2) = sentences and grammar.
  const GAMES = [
    { id: "understand", icon: "🎧", pl: "Słuchaj i zrozum", en: "Listen & understand", lv: [2], help: "Posłuchaj zdania po angielsku i wybierz, co ono znaczy po polsku." },
    { id: "gap", icon: "🧩", pl: "Uzupełnij zdanie", en: "Fill the gap", lv: [2], help: "Przeczytaj zdanie i wybierz brakujące słowo." },
    { id: "build", icon: "🧱", pl: "Ułóż zdanie", en: "Build a sentence", lv: [2], help: "Ułóż zdanie po angielsku. Dotykaj słów w dobrej kolejności." },
    { id: "saysent", icon: "🗣️", pl: "Powiedz zdanie", en: "Say a sentence", lv: [2], help: "Posłuchaj zdania, naciśnij mikrofon i powiedz je po angielsku." },
    { id: "listen", icon: "👂", pl: "Słuchaj i wskaż", en: "Listen & tap", lv: [1], help: "Posłuchaj, co mówi Boo, i dotknij dobrego obrazka." },
    { id: "say", icon: "🎤", pl: "Powiedz to!", en: "Say it", lv: [1], help: "Posłuchaj Boo, naciśnij mikrofon i powtórz słowo po angielsku." },
    { id: "spell", icon: "🔤", pl: "Ułóż słowo", en: "Spell it", lv: [2], help: "Posłuchaj słowa i ułóż je z literek." },
    { id: "memory", icon: "🃏", pl: "Memory", en: "Find pairs", lv: [1, 2], help: "Odkrywaj karty i szukaj par." },
  ];
  const G = (id) => GAMES.find((g) => g.id === id);
  const sentencesFor = (t) => SENTENCES[t.id] || [];

  function showTopic(t) {
    const k = kid();
    const games = GAMES.filter((g) => g.lv.includes(k.level));
    const sents = k.level === 2 ? sentencesFor(t) : [];
    render(`
      <h1>${t.icon} ${t.pl}</h1>
      <p class="sub">${t.en} · wybierz grę</p>
      <div class="grid" style="margin-top:20px">
        ${games.map((g) => `<button class="tile" data-g="${g.id}"><span class="big">${g.icon}</span>${g.pl}<span class="en">${g.en}</span>
          <span class="stars">${"⭐".repeat(k.stars?.[t.id]?.[g.id] || 0) || "&nbsp;"}</span></button>`).join("")}
        ${hasBot() ? `<button class="tile" data-g="chat"><span class="big">💬</span>Rozmowa z Boo<span class="en">Talk about ${t.en.toLowerCase()}</span><span class="stars">&nbsp;</span></button>` : ""}
      </div>
      ${sents.length ? `<h2 class="section-title">Zdania</h2>
        <div class="sent-list">${sents.map((it, i) => `<button class="sent" data-s="${i}"><span class="se">${it.e}</span><span><strong>${esc(it.full)}</strong><small>${esc(it.pl)}</small></span><span aria-hidden="true">🔊</span></button>`).join("")}</div>` : ""}
      <h2 class="section-title">Słówka</h2>
      <div class="grid">${wordsFor(t).map((w, i) => `<button class="tile${w.c ? " colour" : ""}" data-w="${i}"${cc(w, "min-height:120px")}>${w.c ? "" : `<span class="big">${pic(w)}</span>`}<span class="w-en">${esc(w.en)}</span><span class="en">${esc(w.pl)}</span></button>`).join("")}</div>`,
      showHome);
    const play = { listen: gameListen, memory: gameMemory, say: gameSay, spell: gameSpell, understand: gameUnderstand, gap: gameGap, build: gameBuild, saysent: gameSaySentence };
    root.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => {
      const id = b.dataset.g;
      if (id === "chat") return showChat(t.id);
      play[id](t);
    });
    root.querySelectorAll("[data-w]").forEach((b) => b.onclick = () => speak(wordsFor(t)[Number(b.dataset.w)].en));
    root.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => speak(sents[Number(b.dataset.s)].full));
  }

  function gameHeader(t, g, step, total) {
    return `<div class="game-head">
      <div class="grow"><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${step}"><i style="width:${(step / total) * 100}%"></i></div></div>
      <button class="icon-btn" id="help" aria-label="Instrukcja po polsku">❓</button>
    </div>`;
  }
  function wireHelp(g) { const h = $("#help"); if (h) h.onclick = () => sayPl(g.help); }
  const starsFor = (score, total) => (score >= total ? 3 : score >= total - 2 ? 2 : score >= Math.ceil(total / 3) ? 1 : 0);

  function showResult(t, gameId, stars, replay) {
    addStars(t.id, gameId, stars);
    const lines = ["Good try!", "Good job!", "Great job!", "Amazing! You are a star!"];
    render(`
      <div class="result">
        <div class="boo-mini">${boo(stars >= 2 ? "wow" : "happy")}</div>
        <div class="bigstars" aria-label="${stars} z 3 gwiazdek">${[1, 2, 3].map((i) => `<span class="${i <= stars ? "" : "off"}">⭐</span>`).join("")}</div>
        <h1>${lines[stars]}</h1>
        <p class="sub">${["Spróbuj jeszcze raz!", "Dobra robota!", "Świetnie!", "Wspaniale!"][stars]}</p>
        <div class="form-actions" style="justify-content:center">
          <button class="btn btn-primary" id="again">🔁 Jeszcze raz</button>
          <button class="btn btn-ghost" id="other">Inna gra</button>
        </div>
      </div>`, () => showTopic(t));
    speak(lines[stars]);
    $("#again").onclick = replay;
    $("#other").onclick = () => showTopic(t);
  }

  const PRAISE = ["Yes!", "Great!", "Well done!", "Super!"];

  // ---------- Maluch: listen & tap ----------
  function gameListen(t) {
    const g = G("listen");
    const rounds = 6, nOpt = 3;
    const ws = wordsFor(t), targets = pickN(ws, rounds);
    let i = 0, score = 0;
    function round() {
      const target = targets[i];
      const opts = shuffle([target, ...pickN(ws.filter((w) => w !== target && w.en !== target.en), nOpt - 1)]);
      let firstTry = true, locked = false;
      render(`${gameHeader(t, g, i, rounds)}
        <div class="prompt"><button class="speak-btn" id="say" aria-label="Posłuchaj jeszcze raz">🔊</button></div>
        <div class="options three">${opts.map((w, j) => `<button class="opt${w.c ? " colour" : ""}" data-j="${j}" aria-label="obrazek ${j + 1}"${cc(w)}>${pic(w)}</button>`).join("")}</div>`,
        () => showTopic(t));
      wireHelp(g);
      const ask = () => speak(target.en);
      $("#say").onclick = ask; setTimeout(ask, 300);
      root.querySelectorAll(".opt").forEach((b) => b.onclick = async () => {
        if (locked) return;
        const w = opts[Number(b.dataset.j)];
        if (w === target) {
          locked = true; b.classList.add("good"); if (firstTry) score++;
          await speak(pickN(PRAISE, 1)[0]); await speak(target.en);
          i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameListen(t));
        } else {
          firstTry = false; b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
          await speak("Try again!"); await speak(target.en);
        }
      });
    }
    round();
  }

  // ---------- memory (Maluch: picture–picture, Odkrywca: English–Polish) ----------
  function gameMemory(t) {
    const g = G("memory"), k = kid();
    const pairs = k.level === 1 ? 4 : 6;
    const words = pickN(wordsFor(t), pairs);
    const cards = shuffle(words.flatMap((w, idx) => k.level === 1
      ? [{ idx, kind: "pic", w }, { idx, kind: "pic", w }]
      : [{ idx, kind: "en", w }, { idx, kind: "pl", w }]));
    const face = (c) => c.kind === "pic"
      ? `<div class="face front${c.w.c ? " colour" : ""}"${cc(c.w)}>${pic(c.w)}</div>`
      : `<div class="face front word ${c.kind}">${esc(c.kind === "en" ? c.w.en : c.w.pl)}</div>`;
    let open = [], found = 0, moves = 0, busy = false;
    render(`${gameHeader(t, g, 0, pairs)}
      <div class="memory">${cards.map((c, j) => `<button class="card-m" data-j="${j}" aria-label="karta ${j + 1}"><div class="inner">
        <div class="face back">?</div>${face(c)}</div></button>`).join("")}</div>`,
      () => showTopic(t));
    wireHelp(g);
    sayPl(k.level === 1 ? "Znajdź pary!" : "Połącz słowo angielskie z polskim.");
    const progress = $(".progress > i");
    root.querySelectorAll(".card-m").forEach((b) => b.onclick = async () => {
      const c = cards[Number(b.dataset.j)];
      if (busy || b.classList.contains("open") || b.classList.contains("done")) return;
      b.classList.add("open"); open.push(b);
      if (c.kind !== "pl") speak(c.w.en);
      if (open.length < 2) return;
      moves++; busy = true;
      const [a, d] = open.map((x) => cards[Number(x.dataset.j)]);
      if (a.idx === d.idx) {
        open.forEach((x) => { x.classList.remove("open"); x.classList.add("done"); });
        found++; progress.style.width = `${(found / pairs) * 100}%`;
        open = []; busy = false;
        if (found === pairs) {
          await wait(700);
          const extra = moves - pairs;
          showResult(t, g.id, extra <= pairs / 2 ? 3 : extra <= pairs ? 2 : 1, () => gameMemory(t));
        }
      } else {
        await wait(1100);
        open.forEach((x) => x.classList.remove("open"));
        open = []; busy = false;
      }
    });
  }

  // ---------- speaking (shared by "Powiedz to!" and "Powiedz zdanie") ----------
  // The child moves on only by saying it or by pressing "Dalej" – never automatically.
  function speakingRound({ t, g, step, total, cardHtml, target, card = "", cardAttrs = "", rate = 0.8, onDone }) {
    let tries = 0, moving = false;
    render(`${gameHeader(t, g, step, total)}
      <div class="say-card${card}"${cardAttrs}>
        ${cardHtml}
        <button class="speak-btn" id="say" aria-label="Posłuchaj" style="margin-top:14px">🔊</button>
        <button class="mic" id="mic" aria-label="${Recognition ? "Naciśnij i mów" : "Powiedziałem"}">${Recognition ? "🎤" : "✔️"}</button>
        <div class="heard" id="heard">${Recognition ? "Naciśnij mikrofon i mów" : "Powiedz to głośno i naciśnij ✔️"}</div>
        <button class="btn btn-ghost" id="skip" hidden style="margin-top:12px">Dalej ➜</button>
      </div>`, () => showTopic(t));
    wireHelp(g);
    const ask = () => speak(target, "en-GB", rate);
    $("#say").onclick = ask; setTimeout(ask, 300);
    const go = async (ok) => {
      if (moving) return; moving = true;
      await speak(ok ? "Great!" : "Good try!");
      onDone(ok);
    };
    $("#skip").onclick = () => go(false);
    $("#mic").onclick = async () => {
      if (!Recognition) return go(true);
      const mic = $("#mic"), heard = $("#heard");
      if (mic.classList.contains("listening") || moving) return;
      stopAll();
      await wait(250); // let Boo's voice stop so the mic does not hear it
      mic.classList.add("listening"); heard.textContent = "Słucham… mów teraz!";
      const { alts, error } = await listen("en-US");
      mic.classList.remove("listening");
      if (["not-allowed", "service-not-allowed", "audio-capture"].includes(error)) {
        heard.textContent = "Mikrofon jest wyłączony. Rodzic może na niego zezwolić w ustawieniach przeglądarki (ikona kłódki przy adresie strony).";
        $("#skip").hidden = false;
        return;
      }
      if (!alts.length) {
        heard.textContent = "Nic nie słyszę 🙉 Naciśnij 🎤 i powiedz głośniej!";
        sayPl("Nic nie słyszę. Powiedz głośniej.");
        return;
      }
      tries++;
      if (heardMatches(alts, target)) { heard.textContent = `✅ ${alts[0]}`; return go(true); }
      heard.textContent = `Usłyszałem: „${alts[0]}” – spróbuj jeszcze raz!`;
      if (tries >= 2) $("#skip").hidden = false;
      await speak("Try again!"); speak(target, "en-GB", rate);
    };
  }

  function gameSay(t) {
    const g = G("say");
    const rounds = 5, words = pickN(wordsFor(t), rounds);
    let i = 0, score = 0;
    const round = () => {
      const w = words[i];
      speakingRound({
        t, g, step: i, total: rounds, target: w.en, card: w.c ? " colour" : "", cardAttrs: cc(w),
        cardHtml: `${w.c ? "" : `<div class="pic">${pic(w)}</div>`}<div class="word">${esc(w.en)}</div><div class="pl">${esc(w.pl)}</div>`,
        onDone: (ok) => { if (ok) score++; i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameSay(t)); },
      });
    };
    round();
  }

  function gameSaySentence(t) {
    const g = G("saysent");
    const rounds = 4, items = pickN(sentencesFor(t), rounds);
    let i = 0, score = 0;
    const round = () => {
      const it = items[i];
      speakingRound({
        t, g, step: i, total: rounds, target: it.full, rate: 0.85,
        cardHtml: `<div class="pic" style="height:90px;font-size:4rem">${it.e}</div><div class="sentence">${esc(it.full)}</div><div class="pl">${esc(it.pl)}</div>`,
        onDone: (ok) => { if (ok) score++; i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameSaySentence(t)); },
      });
    };
    round();
  }

  // ---------- Odkrywca: spell it (harder, longer words) ----------
  function gameSpell(t) {
    const g = G("spell");
    let pool = wordsFor(t).filter((w) => /^[a-z]{4,10}$/i.test(w.en));
    const long = pool.filter((w) => w.en.length >= 5);
    if (long.length >= 6) pool = long;
    const rounds = Math.min(6, pool.length), words = pickN(pool, rounds);
    let i = 0, score = 0;
    function round() {
      const w = words[i], letters = w.en.toLowerCase().split("");
      let tiles = shuffle(letters.map((l, j) => ({ l, j })));
      if (tiles.map((x) => x.l).join("") === letters.join("") && letters.length > 2) tiles = tiles.reverse();
      let pos = 0, mistakes = 0;
      render(`${gameHeader(t, g, i, rounds)}
        <div class="say-card${w.c ? " colour" : ""}"${cc(w)}>
          ${w.c ? "" : `<div class="pic">${pic(w)}</div>`}
          <div class="pl">${esc(w.pl)}</div>
          <button class="speak-btn" id="say" aria-label="Posłuchaj">🔊</button>
          <div class="spell-slots">${letters.map(() => `<div class="slot"></div>`).join("")}</div>
          <div class="tiles">${tiles.map((x, j) => `<button class="tile-l" data-j="${j}">${x.l}</button>`).join("")}</div>
        </div>`, () => showTopic(t));
      wireHelp(g);
      const ask = () => speak(w.en);
      $("#say").onclick = ask; setTimeout(ask, 300);
      const slots = root.querySelectorAll(".slot");
      root.querySelectorAll(".tile-l").forEach((b) => b.onclick = async () => {
        const x = tiles[Number(b.dataset.j)];
        if (x.l === letters[pos]) {
          slots[pos].textContent = x.l; slots[pos].classList.add("filled"); b.disabled = true; pos++;
          if (pos === letters.length) {
            if (mistakes <= 1) score++;
            await wait(300); await speak(w.en); await speak("Well done!");
            i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameSpell(t));
          } else speakLetter(x.l);
        } else {
          mistakes++; b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
        }
      });
    }
    round();
  }

  // ---------- Odkrywca: listen & understand (English sentence → Polish meaning) ----------
  function gameUnderstand(t) {
    const g = G("understand");
    const all = sentencesFor(t), rounds = 6, items = pickN(all, rounds);
    let i = 0, score = 0;
    function round() {
      const it = items[i];
      const opts = shuffle([it, ...pickN(all.filter((x) => x !== it), 2)]);
      let firstTry = true, locked = false;
      render(`${gameHeader(t, g, i, rounds)}
        <div class="prompt"><button class="speak-btn" id="say" aria-label="Posłuchaj jeszcze raz">🔊</button><span>Listen. What does it mean?</span></div>
        <div class="choices-col">${opts.map((x, j) => `<button class="answer" data-j="${j}">${esc(x.pl)}</button>`).join("")}</div>
        <p class="note" id="reveal" hidden></p>`, () => showTopic(t));
      wireHelp(g);
      const ask = () => speak(it.full, "en-GB", 0.85);
      $("#say").onclick = ask; setTimeout(ask, 300);
      root.querySelectorAll(".answer").forEach((b) => b.onclick = async () => {
        if (locked) return;
        if (opts[Number(b.dataset.j)] === it) {
          locked = true; b.classList.add("good"); if (firstTry) score++;
          const r = $("#reveal"); r.hidden = false; r.innerHTML = `<strong>${esc(it.full)}</strong>`;
          await speak(pickN(PRAISE, 1)[0]); await wait(900);
          i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameUnderstand(t));
        } else {
          firstTry = false; b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
          await speak("Try again!"); ask();
        }
      });
    }
    round();
  }

  // ---------- Odkrywca: fill the gap (grammar) ----------
  function gameGap(t) {
    const g = G("gap");
    const rounds = 8, items = pickN(sentencesFor(t), rounds);
    let i = 0, score = 0;
    function round() {
      const it = items[i];
      const opts = shuffle([it.gap, ...it.x]);
      const [before, after] = it.s.split(/\{[^}]+\}/);
      let firstTry = true, locked = false;
      render(`${gameHeader(t, g, i, rounds)}
        <div class="say-card">
          <div class="pic" style="height:90px;font-size:4rem">${it.e}</div>
          <div class="sentence">${esc(before)}<span class="gap" id="gap">____</span>${esc(after)}</div>
          <div class="pl">${esc(it.pl)}</div>
          <div class="choices-row">${opts.map((o, j) => `<button class="answer" data-j="${j}">${esc(o)}</button>`).join("")}</div>
        </div>`, () => showTopic(t));
      wireHelp(g);
      root.querySelectorAll(".answer").forEach((b) => b.onclick = async () => {
        if (locked) return;
        if (opts[Number(b.dataset.j)] === it.gap) {
          locked = true; b.classList.add("good"); if (firstTry) score++;
          const gap = $("#gap"); gap.textContent = it.gap; gap.classList.add("filled");
          await speak(it.full, "en-GB", 0.85); await wait(300);
          i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameGap(t));
        } else {
          firstTry = false; b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
          speak("Try again!");
        }
      });
    }
    round();
  }

  // ---------- Odkrywca: build a sentence (word order) ----------
  function gameBuild(t) {
    const g = G("build");
    const rounds = 5, items = pickN(sentencesFor(t), rounds);
    let i = 0, score = 0;
    function round() {
      const it = items[i];
      // Tiles without capital letters and final punctuation, so they don't give away the order.
      const words = it.full.split(" ").map((w, j) => (j === 0 && w !== "I" && !w.startsWith("I'") ? w[0].toLowerCase() + w.slice(1) : w).replace(/[.?!,]+$/, ""));
      let tiles = shuffle(words.map((w, j) => ({ w, j })));
      if (tiles.every((x, j) => x.j === j)) tiles = tiles.reverse();
      let pos = 0, mistakes = 0;
      render(`${gameHeader(t, g, i, rounds)}
        <div class="say-card">
          <div class="pic" style="height:80px;font-size:3.6rem">${it.e}</div>
          <div class="pl" style="font-size:1.15rem">${esc(it.pl)}</div>
          <div class="built" id="built" aria-live="polite"></div>
          <div class="tiles words">${tiles.map((x, j) => `<button class="tile-w" data-j="${j}">${esc(x.w)}</button>`).join("")}</div>
          <button class="speak-btn" id="say" aria-label="Posłuchaj zdania" style="margin-top:16px">🔊</button>
        </div>`, () => showTopic(t));
      wireHelp(g);
      $("#say").onclick = () => speak(it.full, "en-GB", 0.85);
      const built = $("#built");
      root.querySelectorAll(".tile-w").forEach((b) => b.onclick = async () => {
        const x = tiles[Number(b.dataset.j)];
        if (x.w === words[pos]) {
          const s = document.createElement("span"); s.textContent = x.w; built.appendChild(s);
          b.disabled = true; pos++;
          if (pos === words.length) {
            if (mistakes <= 1) score++;
            built.classList.add("done"); built.innerHTML = `<span>${esc(it.full)}</span>`;
            await speak(it.full, "en-GB", 0.85); await speak(pickN(PRAISE, 1)[0]);
            i++; i < rounds ? round() : showResult(t, g.id, starsFor(score, rounds), () => gameBuild(t));
          }
        } else {
          mistakes++; b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
        }
      });
    }
    round();
  }

  // ---------- chat with Boo ----------
  function showChat(topicId) {
    const k = kid();
    const t = TOPICS.find((x) => x.id === topicId);
    const log = [];
    const ideas = (IDEAS[k.level] || IDEAS[2]);
    render(`
      <div class="chat">
        <div class="chat-log" id="log" aria-live="polite"></div>
        <div class="ideas">${ideas.map((s) => `<button>${esc(s)}</button>`).join("")}</div>
        <form class="chat-input" id="cform">
          ${Recognition ? `<button type="button" class="mic" id="cmic" aria-label="Mów do Boo">🎤</button>` : ""}
          <input id="ctext" type="text" maxlength="200" autocomplete="off" placeholder="Pisz po angielsku…" aria-label="Wiadomość do Boo">
          <button class="send" type="submit" aria-label="Wyślij">➤</button>
        </form>
      </div>
      <p class="note">Boo to program komputerowy (AI). Nie podawaj nazwiska, adresu ani szkoły. 🙂</p>`,
      () => t ? showTopic(t) : showHome());
    const logEl = $("#log");
    function add(role, text) {
      const div = document.createElement("div");
      div.className = `msg ${role}`;
      if (role === "boo") {
        div.innerHTML = `<span class="boo-face">${boo()}</span><span class="tx"></span><button aria-label="Posłuchaj">🔊</button>`;
        $(".tx", div).textContent = text;
        $("button", div).onclick = () => speakBoo(text);
      } else div.textContent = text;
      logEl.appendChild(div); logEl.scrollTop = logEl.scrollHeight;
      return div;
    }
    // Boo's replies: natural expressive voice from the server; device voice if it is unavailable.
    const voiceCache = new Map();
    const speakBoo = async (text) => {
      const plain = text.replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, "").trim();
      stopAll(); const id = speechId;
      try {
        let url = voiceCache.get(plain);
        if (!url && state.access?.token) {
          const res = await fetch("/api/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: state.access.token, text: plain, level: k.level }) });
          if (res.ok && (res.headers.get("content-type") || "").startsWith("audio/")) { url = URL.createObjectURL(await res.blob()); voiceCache.set(plain, url); }
        }
        if (url && id === speechId && (await playClip(url, id))) return;
      } catch { /* fall back to the device voice */ }
      if (id === speechId) ttsSpeak(plain, "en-GB", 0.9);
    };
    async function send(text) {
      text = text.trim().slice(0, 200); if (!text) return;
      add("kid", text); log.push({ role: "kid", text });
      const typing = add("boo", "…"); typing.classList.add("typing");
      try {
        await refreshAccess();
        if (!hasBot()) { typing.remove(); return showLocked("chat"); }
        const r = await api("/api/chat", { token: state.access.token, level: k.level, topic: topicId, messages: log });
        typing.remove();
        add("boo", r.reply); log.push({ role: "boo", text: r.reply });
        speakBoo(r.reply);
      } catch (e) {
        typing.remove();
        add("boo", e.status === 401 ? "Poproś rodzica, żeby zalogował się ponownie (👪)." : "Oops! Boo can't hear you. Try again in a moment.");
      }
    }
    const hi = t ? `Hi ${k.name}! Let's talk about ${t.en.toLowerCase()}! ${t.icon}` : `Hi ${k.name}! I am Boo. How are you today? 🙂`;
    add("boo", hi); log.push({ role: "boo", text: hi }); speakBoo(hi);
    root.querySelectorAll(".ideas button").forEach((b) => b.onclick = () => send(b.textContent));
    $("#cform").onsubmit = (e) => { e.preventDefault(); const v = $("#ctext").value; $("#ctext").value = ""; send(v); };
    const m = $("#cmic");
    if (m) m.onclick = async () => {
      if (m.classList.contains("listening")) return;
      stopAll(); m.classList.add("listening");
      await wait(250);
      const { alts, error } = await listen("en-US");
      m.classList.remove("listening");
      if (alts[0]) return send(alts[0]);
      const tip = ["not-allowed", "service-not-allowed", "audio-capture"].includes(error)
        ? "Mikrofon jest wyłączony – możesz pisać albo poproś rodzica o zgodę na mikrofon."
        : "Nic nie słyszę – naciśnij 🎤 i powiedz głośniej albo napisz.";
      const note = document.createElement("div"); note.className = "msg kid"; note.style.opacity = ".7"; note.textContent = tip;
      logEl.appendChild(note); logEl.scrollTop = logEl.scrollHeight;
      setTimeout(() => note.remove(), 4000);
    };
  }

  // ---------- parent area ----------
  function englishVoices() {
    loadVoices();
    const score = (v) => (/natural|neural|online|enhanced|premium/i.test(v.name) ? 8 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/GB/.test(v.lang) ? 1 : 0);
    return voices.filter((v) => /^en[-_]/i.test(v.lang)).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
  }
  async function voiceTest() {
    await ttsSpeak("Hello! I am Boo. Elephant. The elephant is very big.", "en-GB", 0.9);
    for (const l of ["a", "b", "c"]) await ttsSpeak(LETTER_NAMES[l], "en-GB", 0.8);
  }

  function showParent() {
    const a = state.access;
    render(`
      <h1>Panel rodzica</h1>
      <p class="sub">Tu zarządzasz dostępem, profilami dzieci i subskrypcją.</p>

      <div class="parent-box">
        <h2>Pakiet</h2>
        ${a ? `<dl class="kv">
            <dt>Pakiet</dt><dd>${esc(a.planName)}</dd>
            <dt>E-mail</dt><dd>${esc(a.email || "")}</dd>
            <dt>Kod dostępu</dt><dd><span class="code">${esc(a.code || "")}</span></dd>
            <dt>Profile dzieci</dt><dd>do ${a.kids}</dd>
            <dt>Rozmowy z Boo</dt><dd>${a.bot ? "tak" : "nie (pakiety Plus i Rodzina)"}</dd>
          </dl>
          <p class="note">Zapisz kod dostępu – z e-mailem pozwala zalogować się na innym urządzeniu.</p>
          <div class="form-actions">
            <button class="btn btn-primary" id="portal">Zarządzaj subskrypcją i fakturami</button>
            ${a.plan !== "rodzina" ? `<a class="btn btn-ghost" href="./#pakiety">Zmień pakiet</a>` : ""}
            <button class="btn btn-danger" id="logout">Wyloguj to urządzenie</button>
          </div>
          <p class="error" id="perr" hidden></p>`
        : `<p>Teraz korzystacie z wersji bezpłatnej (Zwierzęta i Kolory).</p>
          <div class="form-actions"><a class="btn btn-primary" href="./#pakiety">Zobacz pakiety</a></div>
          <form id="loginform" style="margin-top:22px">
            <h2>Masz już pakiet? Zaloguj się</h2>
            <label for="lemail" style="display:block;font-weight:800;margin:12px 0 6px">E-mail podany przy płatności</label>
            <input id="lemail" type="email" autocomplete="email" required style="width:100%;min-height:52px;padding:0 16px;border-radius:16px;border:2px solid var(--line);font:700 1.1rem var(--font)">
            <label for="lcode" style="display:block;font-weight:800;margin:12px 0 6px">Kod dostępu (np. ABCD-1234)</label>
            <input id="lcode" type="text" autocomplete="off" required maxlength="9" style="width:100%;min-height:52px;padding:0 16px;border-radius:16px;border:2px solid var(--line);font:800 1.1rem var(--font);text-transform:uppercase">
            <div class="form-actions"><button class="btn btn-primary" type="submit">Zaloguj</button></div>
            <p class="error" id="lerr" hidden></p>
          </form>`}
      </div>

      <div class="parent-box">
        <h2>Profile dzieci</h2>
        ${state.kids.length ? state.kids.map((k) => `<p>${AVATARS[k.avatar]} <strong>${esc(k.name)}</strong> · ${k.level === 1 ? "Maluch (4–6)" : "Odkrywca (7–10)"} · ⭐ ${totalStars(k)}
          <button class="pill" data-lv="${k.id}" style="margin-left:6px">Zmień poziom</button>
          <button class="pill" data-del="${k.id}">Usuń</button></p>`).join("") : "<p>Brak profili.</p>"}
        <p class="note">Profile i postępy są zapisane tylko na tym urządzeniu. Nie wysyłamy ich na serwer.</p>
      </div>

      <div class="parent-box">
        <h2>Głos Boo</h2>
        <p>Wybierz głos, który najlepiej brzmi na tym urządzeniu. Najładniej brzmią głosy z dopiskiem „Natural”, „Enhanced” lub „Google”.</p>
        ${englishVoices().length ? `<label for="vsel" style="display:block;font-weight:800;margin:10px 0 6px">Głos angielski</label>
        <select id="vsel" style="width:100%;min-height:52px;padding:0 12px;border-radius:16px;border:2px solid var(--line);font:700 1rem var(--font);background:var(--bg)">
          <option value="">Automatycznie (najlepszy dostępny)</option>
          ${englishVoices().map((v) => `<option value="${esc(v.name)}"${state.voice?.name === v.name ? " selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("")}
        </select>` : `<p class="note">Ta przeglądarka nie podaje listy głosów – używamy domyślnego.</p>`}
        <label style="display:block;font-weight:800;margin:14px 0 6px">Tempo mówienia</label>
        <div class="choices" id="vrate">
          ${[[0.8, "🐢 Wolniej"], [1, "Normalnie"], [1.15, "🐇 Szybciej"]].map(([r, l]) => `<button type="button" class="choice" data-r="${r}" aria-pressed="${(state.voice?.rate || 1) === r}">${l}</button>`).join("")}
        </div>
        <div class="form-actions"><button class="btn btn-ghost" id="vtest">▶ Posłuchaj</button></div>
      </div>

      <div class="parent-box">
        <h2>Bezpieczeństwo</h2>
        <p>Boo to asystent AI, który rozmawia tylko po angielsku na tematy dla dzieci. Rozmowy nie są zapisywane na naszym serwerze. Zalecamy, by młodsze dzieci rozmawiały z Boo w obecności dorosłego.</p>
        <p><a href="regulamin.html">Regulamin</a> · <a href="polityka-prywatnosci.html">Polityka prywatności</a></p>
      </div>`, kid() ? showHome : showProfiles);

    const vsel = $("#vsel");
    if (vsel) vsel.onchange = () => { state.voice = { ...(state.voice || {}), name: vsel.value || null }; save(); voiceTest(); };
    root.querySelectorAll("#vrate .choice").forEach((b) => b.onclick = () => {
      state.voice = { ...(state.voice || {}), rate: Number(b.dataset.r) }; save();
      root.querySelectorAll("#vrate .choice").forEach((x) => x.setAttribute("aria-pressed", x === b));
      voiceTest();
    });
    $("#vtest").onclick = voiceTest;
    const portal = $("#portal");
    if (portal) portal.onclick = async () => {
      try { await refreshAccess(); const r = await api("/api/portal", { token: state.access.token }); location.href = r.url; }
      catch (e) { const p = $("#perr"); p.hidden = false; p.textContent = e.message; }
    };
    const lo = $("#logout");
    if (lo) lo.onclick = () => { state.access = null; state.login = null; save(); showParent(); };
    const lf = $("#loginform");
    if (lf) lf.onsubmit = async (e) => {
      e.preventDefault();
      const err = $("#lerr"); err.hidden = true;
      const creds = { email: $("#lemail").value.trim(), code: $("#lcode").value.trim() };
      try {
        state.access = await api("/api/login", creds);
        state.login = { email: creds.email, code: state.access.code }; save();
        showParent();
      } catch (ex) { err.hidden = false; err.textContent = ex.message; }
    };
    root.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => {
      const k = state.kids.find((x) => x.id === b.dataset.del);
      if (!confirm(`Usunąć profil ${k.name} razem z gwiazdkami?`)) return;
      state.kids = state.kids.filter((x) => x !== k);
      if (state.kidId === k.id) state.kidId = state.kids[0]?.id || null;
      save(); showParent();
    });
    root.querySelectorAll("[data-lv]").forEach((b) => b.onclick = () => {
      const k = state.kids.find((x) => x.id === b.dataset.lv);
      k.level = k.level === 1 ? 2 : 1; save(); showParent();
    });
  }

  // ---------- start ----------
  async function start() {
    // Arriving from the success page: access handed over via sessionStorage.
    try {
      const handoff = sessionStorage.getItem("engiboo:access");
      if (handoff) {
        const a = JSON.parse(handoff);
        state.access = a; state.login = { email: a.email, code: a.code }; save();
        sessionStorage.removeItem("engiboo:access");
      }
    } catch { /* ignore */ }
    await Promise.race([refreshAccess(), wait(3000)]);
    kid() ? showHome() : showProfiles();
  }
  start();
})();
