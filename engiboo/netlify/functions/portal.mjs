// POST /api/portal  { token }  -> Stripe customer portal URL (invoices, card, cancel)
import { json, readJson, stripe, verifyToken, siteUrl } from "../lib/engiboo.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const access = verifyToken((await readJson(req)).token);
  if (!access) return json({ error: "Zaloguj się ponownie." }, 401);
  try {
    const params = { customer: access.customerId, return_url: `${siteUrl(req)}/app.html`, locale: "pl" };
    if (process.env.STRIPE_PORTAL_CONFIG) params.configuration = process.env.STRIPE_PORTAL_CONFIG;
    const session = await stripe("POST", "billing_portal/sessions", params);
    return json({ url: session.url });
  } catch (e) {
    console.error("portal failed:", e.message);
    return json({ error: "Panel płatności jest chwilowo niedostępny." }, 502);
  }
};

export const config = { path: "/api/portal" };
