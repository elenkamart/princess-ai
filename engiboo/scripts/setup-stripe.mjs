// One-time Stripe setup for Engiboo: products, monthly PLN prices and the customer portal.
// Usage:  STRIPE_SECRET_KEY=sk_... node scripts/setup-stripe.mjs
// Safe to run again: existing Engiboo products/prices are reused.
import { PLANS, stripe } from "../netlify/lib/engiboo.mjs";

const out = {};
for (const [plan, p] of Object.entries(PLANS)) {
  const found = await stripe("GET", "products/search", { query: `metadata['engiboo_plan']:'${plan}' AND active:'true'` });
  let product = found.data[0];
  if (!product) {
    product = await stripe("POST", "products", {
      name: p.name,
      description: p.bot
        ? `Gry i ćwiczenia + rozmowy z Boo (AI). Profile dzieci: ${p.kids}.`
        : "Gry i ćwiczenia z angielskiego dla 1 dziecka.",
      metadata: { engiboo_plan: plan },
    });
  }
  const prices = await stripe("GET", "prices", { product: product.id, active: "true", limit: 20 });
  let price = prices.data.find((x) => x.unit_amount === p.price && x.currency === "pln" && x.recurring?.interval === "month");
  if (!price) {
    price = await stripe("POST", "prices", {
      product: product.id, currency: "pln", unit_amount: p.price,
      recurring: { interval: "month" }, metadata: { engiboo_plan: plan },
    });
  }
  out[`PRICE_${plan.toUpperCase()}`] = price.id;
}

const configs = await stripe("GET", "billing_portal/configurations", { limit: 20 });
let portal = configs.data.find((c) => c.metadata?.engiboo === "1" && c.active);
if (!portal) {
  portal = await stripe("POST", "billing_portal/configurations", {
    business_profile: { headline: "Engiboo – zarządzaj subskrypcją" },
    features: {
      invoice_history: { enabled: "true" },
      payment_method_update: { enabled: "true" },
      customer_update: { enabled: "true", allowed_updates: { 0: "email", 1: "address", 2: "tax_id" } },
      subscription_cancel: { enabled: "true", mode: "at_period_end" },
    },
    metadata: { engiboo: "1" },
  });
}
out.STRIPE_PORTAL_CONFIG = portal.id;

console.log("\nDodaj te zmienne w Netlify (Site configuration → Environment variables):\n");
for (const [k, v] of Object.entries(out)) console.log(`${k}=${v}`);
