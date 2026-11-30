from functools import lru_cache

import stripe
from fastapi import Header

from app.core.config import settings
from app.services import auth
from app.services.billing import Billing
from app.services.store import Store


@lru_cache
def get_store() -> Store:
    return Store(settings.store_path)


@lru_cache
def get_billing() -> Billing:
    if settings.stripe_ca_bundle:
        stripe.ca_bundle_path = settings.stripe_ca_bundle
    client = stripe.StripeClient(settings.stripe_secret_key) if settings.stripe_secret_key else None
    return Billing(client, get_store(), settings.stripe_webhook_secret)


@lru_cache
def get_sender() -> auth.EmailSender:
    return auth.EmailSender(settings.resend_api_key, settings.email_from)


def bearer_token(authorization: str | None = Header(default=None)) -> str | None:
    if authorization and authorization.lower().startswith("bearer "):
        return authorization[7:].strip()
    return None
