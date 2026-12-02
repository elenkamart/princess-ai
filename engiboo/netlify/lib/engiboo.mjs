// Shared helpers for Engiboo serverless functions (Netlify Functions, Node 18+).
import crypto from "node:crypto";

export const PLANS = {
  start:   { name: "Engiboo Start",   price: 4900,  kids: 1, bot: false },
  plus:    { name: "Engiboo Plus",    price: 8900,  kids: 1, bot: true  },
  rodzina: { name: "Engiboo Rodzina", price: 12900, kids: 3, bot: true  },
};

export function env(name, fallback) {
  const v = process.env[name];
  if (v === undefined || v === "") {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing environment variable ${name}`);
  }
  return v;
}

export function priceIdFor(plan) {
  return env(`PRICE_${plan.toUpperCase()}`);
}

export function planForPriceId(priceId) {
  for (const plan of Object.keys(PLANS)) {
    if (process.env[`PRICE_${plan.toUpperCase()}`] === priceId) return plan;
  }
  return null;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}

// ---------- Stripe (plain REST, no SDK) ----------
function formEncode(obj, prefix, out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === "object") formEncode(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out;
}

export async function stripe(method, path, params) {
  const url = new URL(`https://api.stripe.com/v1/${path}`);
  const init = {
    method,
    headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` },
  };
  if (params && method === "GET") {
    for (const pair of formEncode(params)) {
      const [k, v] = pair.split("=");
      url.searchParams.append(decodeURIComponent(k), decodeURIComponent(v));
    }
  } else if (params) {
    init.headers["content-type"] = "application/x-www-form-urlencoded";
    init.body = formEncode(params).join("&");
  }
  const res = await fetch(url, init);
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Stripe error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Active (or trialing) subscription of a customer, with its plan name. */
export async function activePlan(customerId) {
  const subs = await stripe("GET", "subscriptions", { customer: customerId, status: "all", limit: 10 });
  for (const s of subs.data) {
    if (s.status !== "active" && s.status !== "trialing") continue;
    const plan = s.metadata?.plan || planForPriceId(s.items?.data?.[0]?.price?.id);
    if (plan && PLANS[plan]) return { plan, subscriptionId: s.id, periodEnd: s.current_period_end ?? s.items?.data?.[0]?.current_period_end };
  }
  return null;
}

// ---------- Access codes & tokens ----------
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function newAccessCode() {
  const bytes = crypto.randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

export function normalizeCode(code) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^(.{4})(.{4})$/, "$1-$2");
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const TOKEN_DAYS = 7;

export function signToken(customerId, plan) {
  const payload = Buffer.from(JSON.stringify({
    c: customerId, p: plan, e: Math.floor(Date.now() / 1000) + TOKEN_DAYS * 86400,
  })).toString("base64url");
  const sig = crypto.createHmac("sha256", env("TOKEN_SECRET")).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyToken(token) {
  const [payload, sig] = String(token || "").split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", env("TOKEN_SECRET")).update(payload).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!data.e || data.e < Date.now() / 1000) return null;
    if (!PLANS[data.p]) return null;
    return { customerId: data.c, plan: data.p, exp: data.e };
  } catch { return null; }
}

export function accessResponse(customer, plan, code) {
  return {
    token: signToken(customer.id, plan),
    plan,
    planName: PLANS[plan].name,
    kids: PLANS[plan].kids,
    bot: PLANS[plan].bot,
    email: customer.email,
    code,
  };
}

/** Make sure the customer has an access code; returns it. */
export async function ensureAccessCode(customer) {
  if (customer.metadata?.access_code) return customer.metadata.access_code;
  const code = newAccessCode();
  await stripe("POST", `customers/${customer.id}`, { metadata: { access_code: code } });
  return code;
}

// Best-effort, per-instance rate limit (serverless instances are short-lived).
const buckets = new Map();
export function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key) || { n: 0, t: now };
  if (now - b.t > windowMs) { b.n = 0; b.t = now; }
  b.n++;
  buckets.set(key, b);
  return b.n > max;
}

export function siteUrl(req) {
  return (process.env.SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
}
