// GET /api/verify?session_id=cs_...  -> access token + access code after a successful Checkout
import { json, stripe, activePlan, ensureAccessCode, accessResponse, rateLimited } from "../lib/engiboo.mjs";

export default async (req) => {
  const ip = req.headers.get("x-nf-client-connection-ip") || "anon";
  if (rateLimited(`verify:${ip}`, 30, 60_000)) return json({ error: "Za dużo prób." }, 429);

  const id = new URL(req.url).searchParams.get("session_id") || "";
  if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return json({ error: "Brak identyfikatora płatności." }, 400);
  try {
    const session = await stripe("GET", `checkout/sessions/${id}`);
    if (session.status !== "complete" || !session.customer) {
      return json({ error: "Płatność nie została jeszcze zakończona." }, 402);
    }
    const customer = await stripe("GET", `customers/${session.customer}`);
    const active = await activePlan(customer.id);
    if (!active) return json({ error: "Subskrypcja nie jest jeszcze aktywna. Odśwież stronę za chwilę." }, 402);
    const code = await ensureAccessCode(customer);
    return json(accessResponse(customer, active.plan, code));
  } catch (e) {
    console.error("verify failed:", e.message);
    return json({ error: "Nie udało się potwierdzić płatności." }, 502);
  }
};

export const config = { path: "/api/verify" };
