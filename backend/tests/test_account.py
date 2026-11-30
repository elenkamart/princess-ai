import json
import time
from types import SimpleNamespace as NS

import stripe
from fastapi.testclient import TestClient

from app.api.v1 import deps
from app.main import app
from app.services import auth
from app.services.billing import Billing

client = TestClient(app)
SECRET = "whsec_test"


class FakeSessions:
    def __init__(self, sessions):
        self.sessions = sessions
        self.created = []

    def retrieve(self, session_id, params=None):
        return self.sessions[session_id]

    def create(self, params=None):
        self.created.append(params)
        return NS(url="https://checkout.stripe.com/c/pay/cs_test_new")


class FakeClient:
    def __init__(self, sessions):
        self.v1 = NS(checkout=NS(sessions=FakeSessions(sessions)),
                     prices=NS(list=lambda params=None: NS(data=[NS(id="price_" + params["lookup_keys"][0])])))
        self._real = stripe.StripeClient("sk_test_unused")

    def construct_event(self, payload, sig, secret):
        return self._real.construct_event(payload, sig, secret)


def paid_session(sid="cs_test_1", status="paid", pack="tryon_5", qty=1, email="Ana@Example.com"):
    item = NS(price=NS(lookup_key=pack), quantity=qty)
    return NS(id=sid, payment_status=status, customer_details=NS(email=email), customer_email=None,
              customer="cus_1", payment_intent="pi_1", line_items=NS(data=[item]))


def use_billing(store, sessions):
    billing = Billing(FakeClient(sessions), store, SECRET)
    app.dependency_overrides[deps.get_billing] = lambda: billing
    return billing


def signed(event: dict):
    payload = json.dumps(event)
    ts = int(time.time())
    sig = stripe.WebhookSignature._compute_signature(f"{ts}.{payload}", SECRET)
    return payload, {"stripe-signature": f"t={ts},v1={sig}", "content-type": "application/json"}


def event(kind, obj):
    return {"id": "evt_1", "object": "event", "type": kind, "api_version": "2026-11-18.endive", "created": 1, "livemode": False,
            "pending_webhooks": 0, "request": None, "data": {"object": obj}}


def test_login_with_email_code(fresh_store) -> None:
    r = client.post("/api/v1/auth/request-code", json={"email": " Ana@Example.com "})
    code = r.json()["dev_code"]
    assert client.post("/api/v1/auth/verify", json={"email": "ana@example.com", "code": "000000" if code != "000000" else "111111"}).status_code == 400
    r = client.post("/api/v1/auth/verify", json={"email": "ana@example.com", "code": code})
    assert r.status_code == 200
    token = r.json()["token"]
    me = client.get("/api/v1/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json() == {"email": "ana@example.com", "credits": 0}
    # a code works only once
    assert client.post("/api/v1/auth/verify", json={"email": "ana@example.com", "code": code}).status_code == 400


def test_bad_email_and_code_limit(fresh_store) -> None:
    assert client.post("/api/v1/auth/request-code", json={"email": "nope"}).status_code == 400
    for _ in range(auth.MAX_CODES_PER_HOUR):
        assert client.post("/api/v1/auth/request-code", json={"email": "a@b.co"}).status_code == 200
    assert client.post("/api/v1/auth/request-code", json={"email": "a@b.co"}).status_code == 429


def test_checkout_creates_session(fresh_store) -> None:
    billing = use_billing(fresh_store, {})
    r = client.post("/api/v1/billing/checkout", json={"pack": "tryon_5"})
    assert r.json()["url"].startswith("https://checkout.stripe.com/")
    params = billing.client.v1.checkout.sessions.created[0]
    assert params["mode"] == "payment" and "payment_method_types" not in params
    assert params["line_items"] == [{"price": "price_tryon_5", "quantity": 1}]
    assert "{CHECKOUT_SESSION_ID}" in params["success_url"]
    assert client.post("/api/v1/billing/checkout", json={"pack": "free"}).status_code == 404


def test_webhook_grants_credits_once(fresh_store) -> None:
    use_billing(fresh_store, {"cs_test_1": paid_session()})
    payload, headers = signed(event("checkout.session.completed", {"id": "cs_test_1", "object": "checkout.session"}))
    assert client.post("/api/v1/billing/webhook", content=payload, headers=headers).status_code == 200
    assert client.post("/api/v1/billing/webhook", content=payload, headers=headers).status_code == 200
    assert fresh_store.credits("ana@example.com") == 5


def test_webhook_rejects_bad_signature(fresh_store) -> None:
    use_billing(fresh_store, {"cs_test_1": paid_session()})
    payload, headers = signed(event("checkout.session.completed", {"id": "cs_test_1", "object": "checkout.session"}))
    headers["stripe-signature"] = headers["stripe-signature"][:-4] + "0000"
    assert client.post("/api/v1/billing/webhook", content=payload, headers=headers).status_code == 400
    assert fresh_store.credits("ana@example.com") == 0


def test_unpaid_session_grants_nothing(fresh_store) -> None:
    use_billing(fresh_store, {"cs_test_2": paid_session("cs_test_2", status="unpaid")})
    payload, headers = signed(event("checkout.session.completed", {"id": "cs_test_2", "object": "checkout.session"}))
    client.post("/api/v1/billing/webhook", content=payload, headers=headers)
    assert fresh_store.credits("ana@example.com") == 0
    assert client.get("/api/v1/billing/session/cs_test_2").json() == {"paid": False}


def test_return_page_logs_in_once(fresh_store) -> None:
    use_billing(fresh_store, {"cs_test_3": paid_session("cs_test_3", pack="tryon_15")})
    first = client.get("/api/v1/billing/session/cs_test_3").json()
    assert first["paid"] and first["credits"] == 15 and first["token"]
    second = client.get("/api/v1/billing/session/cs_test_3").json()
    assert second["credits"] == 15 and "token" not in second


def test_refund_takes_credits_back(fresh_store) -> None:
    use_billing(fresh_store, {"cs_test_1": paid_session()})
    client.get("/api/v1/billing/session/cs_test_1")
    assert fresh_store.spend_credit("ana@example.com")
    payload, headers = signed(event("charge.refunded", {"id": "ch_1", "object": "charge", "payment_intent": "pi_1", "amount": 299, "amount_refunded": 299}))
    client.post("/api/v1/billing/webhook", content=payload, headers=headers)
    assert fresh_store.credits("ana@example.com") == 0
