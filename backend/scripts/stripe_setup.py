"""Create the try-on pack products and prices in Stripe (safe to run again).

Usage:  STRIPE_SECRET_KEY=sk_test_... python scripts/stripe_setup.py
Prices are in EUR with a PLN option (for BLIK); all include VAT (tax_behavior=inclusive).
"""

import os
import sys

import stripe

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.services.billing import PACKS  # noqa: E402

TAX_CODE = "txcd_10000000"  # general electronically supplied services


def main() -> None:
    if os.environ.get("STRIPE_CA_BUNDLE"):
        stripe.ca_bundle_path = os.environ["STRIPE_CA_BUNDLE"]
    client = stripe.StripeClient(os.environ["STRIPE_SECRET_KEY"])
    for pack in PACKS.values():
        existing = client.v1.prices.list(params={"lookup_keys": [pack.lookup_key], "limit": 1})
        pln = {"pln": {"unit_amount": pack.amount_pln_grosze, "tax_behavior": "inclusive"}}
        if existing.data:
            client.v1.prices.update(existing.data[0].id, params={"currency_options": pln})
            print(f"{pack.lookup_key}: exists ({existing.data[0].id}), PLN price set")
            continue
        product = client.v1.products.create(
            params={"name": pack.name, "tax_code": TAX_CODE, "metadata": {"credits": str(pack.credits)}}
        )
        price = client.v1.prices.create(
            params={
                "product": product.id,
                "currency": "eur",
                "unit_amount": pack.amount_eur_cents,
                "lookup_key": pack.lookup_key,
                "tax_behavior": "inclusive",
                "currency_options": pln,
            }
        )
        print(f"{pack.lookup_key}: created {product.id} / {price.id}")


if __name__ == "__main__":
    main()
