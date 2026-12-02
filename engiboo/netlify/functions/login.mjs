// POST /api/login  { email, code }  -> access token (parent logs in on a new device / refreshes access)
import { json, readJson, stripe, activePlan, accessResponse, normalizeCode, safeEqual, rateLimited } from "../lib/engiboo.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const ip = req.headers.get("x-nf-client-connection-ip") || "anon";
  if (rateLimited(`login:${ip}`, 10, 10 * 60_000)) return json({ error: "Za dużo prób logowania. Spróbuj za 10 minut." }, 429);

  const body = await readJson(req);
  const typed = String(body.email || "").trim();
  const email = typed.toLowerCase();
  const code = normalizeCode(body.code);
  if (!/^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/.test(email) || code.length !== 9) {
    return json({ error: "Podaj e-mail i kod dostępu (np. ABCD-1234)." }, 400);
  }
  try {
    // The list filter is exact and immediate (but case-sensitive); search is case-insensitive but indexed with a delay.
    const lists = await Promise.all([...new Set([typed, email])].map((e) => stripe("GET", "customers", { email: e, limit: 10 })));
    const search = await stripe("GET", "customers/search", { query: `email:'${email}'`, limit: 10 }).catch(() => ({ data: [] }));
    const seen = new Set();
    const customers = [...lists.flatMap((l) => l.data), ...search.data].filter((c) => !seen.has(c.id) && seen.add(c.id));
    for (const customer of customers) {
      const stored = customer.metadata?.access_code;
      if (!stored || !safeEqual(stored, code)) continue;
      const active = await activePlan(customer.id);
      if (!active) return json({ error: "Subskrypcja jest nieaktywna. Wybierz pakiet, aby wrócić do nauki." }, 402);
      return json(accessResponse(customer, active.plan, stored));
    }
    return json({ error: "Nieprawidłowy e-mail lub kod dostępu." }, 401);
  } catch (e) {
    console.error("login failed:", e.message);
    return json({ error: "Logowanie chwilowo nie działa. Spróbuj ponownie." }, 502);
  }
};

export const config = { path: "/api/login" };
