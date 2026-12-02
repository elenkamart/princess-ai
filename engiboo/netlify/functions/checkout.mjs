// POST /api/checkout  { plan, consent }  ->  { url }  (Stripe Checkout, monthly subscription)
import { PLANS, json, readJson, stripe, priceIdFor, siteUrl, rateLimited } from "../lib/engiboo.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const ip = req.headers.get("x-nf-client-connection-ip") || "anon";
  if (rateLimited(`checkout:${ip}`, 20, 60_000)) return json({ error: "Za dużo prób. Spróbuj za chwilę." }, 429);

  const { plan, consent } = await readJson(req);
  if (!PLANS[plan]) return json({ error: "Nieznany pakiet." }, 400);
  if (consent !== true) return json({ error: "Zaakceptuj Regulamin, aby przejść do płatności." }, 400);

  const base = siteUrl(req);
  const consentAt = new Date().toISOString();
  try {
    const session = await stripe("POST", "checkout/sessions", {
      mode: "subscription",
      locale: "pl",
      line_items: { 0: { price: priceIdFor(plan), quantity: 1 } },
      success_url: `${base}/sukces.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/#pakiety`,
      allow_promotion_codes: "true",
      metadata: { plan, terms_consent_at: consentAt },
      subscription_data: { metadata: { plan, terms_consent_at: consentAt } },
      custom_text: {
        submit: { message: "Subskrypcja odnawia się co miesiąc. Możesz ją anulować w każdej chwili w panelu rodzica Engiboo." },
      },
    });
    return json({ url: session.url });
  } catch (e) {
    console.error("checkout failed:", e.message);
    return json({ error: "Nie udało się rozpocząć płatności. Spróbuj ponownie." }, 502);
  }
};

export const config = { path: "/api/checkout" };
