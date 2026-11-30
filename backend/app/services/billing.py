"""Stripe Checkout for prepaid try-on packs, and fulfilment from webhooks.

Packs are one-time purchases (Checkout Sessions in payment mode). Credits are
granted only from a paid Checkout Session — by the webhook, or by the return
page as a backup — and each session is granted once.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass

import stripe

from app.services.store import Store

log = logging.getLogger("princess.billing")


@dataclass(frozen=True)
class Pack:
    lookup_key: str
    credits: int
    amount_eur_cents: int
    amount_pln_grosze: int
    name: str


PACKS: dict[str, Pack] = {
    p.lookup_key: p
    for p in (
        Pack("tryon_1", 1, 99, 429, "Princess AI — 1 try-on"),
        Pack("tryon_5", 5, 299, 1299, "Princess AI — 5 try-ons"),
        Pack("tryon_15", 15, 699, 2999, "Princess AI — 15 try-ons"),
    )
}
INTEGRATION_ID = "princess_tryon_packs_QwXkLmZa"
FULFIL_EVENTS = {"checkout.session.completed", "checkout.session.async_payment_succeeded"}


class BillingError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


class Billing:
    def __init__(self, client: stripe.StripeClient | None, store: Store, webhook_secret: str) -> None:
        self.client, self.store, self.webhook_secret = client, store, webhook_secret
        self._price_ids: dict[str, str] = {}

    def _require_client(self) -> stripe.StripeClient:
        if not self.client:
            raise BillingError(503, "payments_not_configured", "Payments are not configured (STRIPE_SECRET_KEY).")
        return self.client

    def price_id(self, lookup_key: str) -> str:
        if lookup_key not in self._price_ids:
            prices = self._require_client().v1.prices.list(params={"lookup_keys": [lookup_key], "active": True, "limit": 1})
            if not prices.data:
                raise BillingError(503, "pack_missing", f"No active Stripe price with lookup key '{lookup_key}'. Run scripts/stripe_setup.py.")
            self._price_ids[lookup_key] = prices.data[0].id
        return self._price_ids[lookup_key]

    def create_checkout(self, pack: str, base_url: str, email: str | None) -> str:
        if pack not in PACKS:
            raise BillingError(404, "unknown_pack", f"Unknown pack '{pack}'.")
        params: dict = {
            "mode": "payment",
            "line_items": [{"price": self.price_id(pack), "quantity": 1}],
            "customer_creation": "always",
            "success_url": f"{base_url}/studio/?paid={{CHECKOUT_SESSION_ID}}#try",
            "cancel_url": f"{base_url}/studio/#try",
            "locale": "auto",
            "integration_identifier": INTEGRATION_ID,
            "metadata": {"pack": pack},
        }
        if email:
            params["customer_email"] = email
        session = self._require_client().v1.checkout.sessions.create(params=params)
        return session.url

    def fulfil(self, session_id: str) -> str | None:
        """Grant the credits of a paid Checkout Session once. Returns the buyer's email, or None if unpaid."""
        session = self._require_client().v1.checkout.sessions.retrieve(session_id, params={"expand": ["line_items.data.price"]})
        if session.payment_status == "unpaid":
            return None
        email = (session.customer_details.email if session.customer_details else None) or session.customer_email
        if not email:
            log.error("Paid session %s has no email", session_id)
            return None
        email = email.strip().lower()
        credits = 0
        for item in session.line_items.data:
            pack = PACKS.get(item.price.lookup_key or "")
            if pack:
                credits += pack.credits * (item.quantity or 1)
        if credits <= 0:
            log.error("Paid session %s has no known pack", session_id)
            return None
        self.store.ensure_account(email, session.customer if isinstance(session.customer, str) else None)
        payment_intent = session.payment_intent if isinstance(session.payment_intent, str) else None
        if self.store.record_purchase(session_id, email, credits, payment_intent):
            log.info("Granted %s credits for %s", credits, session_id)
        return email

    def handle_webhook(self, payload: bytes, signature: str | None) -> str:
        if not self.webhook_secret:
            raise BillingError(503, "webhook_not_configured", "STRIPE_WEBHOOK_SECRET is not set.")
        try:
            event = self._require_client().construct_event(payload, signature, self.webhook_secret)
        except (ValueError, stripe.SignatureVerificationError) as exc:
            raise BillingError(400, "bad_signature", "Invalid webhook signature.") from exc
        obj = event.data.object.to_dict()
        if event.type in FULFIL_EVENTS:
            self.fulfil(obj["id"])
        elif event.type == "checkout.session.async_payment_failed":
            log.info("Async payment failed for %s", obj["id"])
        elif event.type == "charge.refunded":
            if obj.get("amount_refunded") and obj.get("amount_refunded") >= obj.get("amount", 0):
                self._reverse(obj.get("payment_intent"), "refunded")
        elif event.type == "charge.dispute.created":
            self._reverse(obj.get("payment_intent"), "disputed")
        return event.type

    def _reverse(self, payment_intent: str | None, status: str) -> None:
        if not payment_intent:
            return
        row = self.store.purchase_by_payment_intent(payment_intent)
        if row and self.store.reverse_purchase(row["session_id"], status):
            log.info("Took back %s credits from %s (%s)", row["credits"], row["email"], status)
