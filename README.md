# Princess AI

Monorepo with Flutter mobile app and FastAPI backend.

## Structure
- `mobile/` Flutter app
- `backend/` FastAPI API
- `docs/` architecture notes

## Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Swagger: `http://127.0.0.1:8000/docs`

## Flutter
```bash
cd mobile
flutter pub get
flutter run
```
Android emulator uses `http://10.0.2.2:8000`; web/desktop uses `http://127.0.0.1:8000`.

## Web fitting room
`web/index.html` is a virtual fitting room: the brand's shoot videos as a moving lookbook, the pieces of each look on the left, and a try-on studio where a visitor uploads a photo and gets a generated photo of themselves in the chosen look. The interface is in 8 languages (RU, PL, EN, DE, UK, FR, ES, IT), picked from the browser language or the switcher.

Generation runs on the backend (`POST /api/v1/try-on`) with Google's Gemini image model:

```bash
cd backend
GEMINI_API_KEY=your-key uvicorn app.main:app --reload
# open http://127.0.0.1:8000/studio/
```

Without `GEMINI_API_KEY` the page works but shows that generation is not connected. To serve the page from another host, put the API address in `<meta name="princess-api" content="https://your-api/api/v1">`.

## Payments (Stripe)
Visitors pay before every generation; there are no free try-ons. Packs: 1 / 5 / 15 try-ons for 0.99 / 2.99 / 6.99 EUR (4.29 / 12.99 / 29.99 PLN, so Polish buyers can use BLIK). Prices include VAT.

1. Create the products once: `cd backend && STRIPE_SECRET_KEY=sk_test_... python scripts/stripe_setup.py`
2. Run the API with `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PUBLIC_BASE_URL`, `GEMINI_API_KEY` and `RESEND_API_KEY`.
3. In the Stripe Dashboard add a webhook endpoint `https://your-domain/api/v1/billing/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded` and `charge.dispute.created`; put its signing secret in `STRIPE_WEBHOOK_SECRET`. Locally: `stripe listen --forward-to localhost:8000/api/v1/billing/webhook`.

Flow: the page sends the buyer to Stripe Checkout; the webhook (or the return page as a backup) adds the pack's try-ons to the buyer's email once; each generation spends one try-on and a failed generation gives it back. Returning buyers log in with a 6-digit code sent to their email.
