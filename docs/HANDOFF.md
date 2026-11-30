# Princess AI — состояние проекта и следующий шаг

## Что сделано
- `web/index.html` — AI-примерочная: видео-лукбук (18 образов из съёмок бренда), детали образа слева, загрузка фото пользователя и генерация «я в этом образе». Интерфейс на 8 языках (RU, PL, EN, DE, UK, FR, ES, IT). Видео и кадры — `web/assets/`.
- `backend/` (FastAPI): `POST /api/v1/try-on` отправляет фото и опорный кадр образа (`backend/app/looks/*.jpg`) в Gemini (`GEMINI_API_KEY`, модель `TRY_ON_MODEL`, по умолчанию `gemini-2.5-flash-image`; доступна и `gemini-3.1-flash-image`) и возвращает картинку. Ничего не хранит. Страница отдаётся на `/studio`. Тесты: `cd backend && python -m pytest`.
- Ключ Gemini проверен: он рабочий, но на бесплатном тарифе квота на картинки 0 → нужно включить billing в Google AI Studio.
- `docs/reels-scripts.md` — сценарии 5 рекламных рилсов.

## Решения владельца
- Генерация не должна идти за счёт владельца: **сначала оплата, потом генерация**, без бесплатных примерок.
- Платёжная система: Stripe (Payments + Billing). Владелец в Польше: карты, BLIK, Apple/Google Pay; валюта EUR и/или PLN.
- Модель продажи (обсуждалась, не утверждена): пакеты примерок, например 1 = 0,99 €, 5 = 2,99 €, 15 = 6,99 €; возможна подписка. Вход без пароля — по почте, которую собирает Stripe Checkout; купленные примерки привязаны к этой почте.

## Следующий шаг (новая сессия в окружении `princess-ai`)
1. Владелец добавляет в окружение `princess-ai` секреты: Gemini (`generativelanguage.googleapis.com`, заголовок `x-goog-api-key`) и Stripe test key (`api.stripe.com`, Bearer `sk_test_…`).
2. `npm install -g @stripe/cli`, `stripe agent setup --client claude-code -y`.
3. Спланировать интеграцию: `stripe tools plan --message "<контекст выше>"` (скилл stripe-implementation-planner), согласовать с владельцем пакеты/подписку и цены.
4. Реализовать: Checkout Session для пакетов (и/или подписки через Billing), webhook `checkout.session.completed` → начисление примерок, проверка баланса перед `/try-on`, вход по ссылке на почту, тесты, тестовые карты Stripe.
