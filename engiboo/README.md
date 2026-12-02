# Engiboo – angielski dla dzieci (engiboo.pl)

Platforma marki **Engiboo** (Andy’s Easy English): strona dla rodziców z pakietami i płatnością,
**Strefa dziecka** z grami po angielsku oraz rozmowy z **Boo** – asystentem AI.

## Co jest w środku
| Część | Pliki |
|---|---|
| Strona główna, pakiety, płatność | `public/index.html` |
| Strefa dziecka (profile, 8 tematów, 4 gry, czat z Boo, panel rodzica) | `public/app.html`, `public/app.css`, `public/js/app.js`, `public/js/words.js` |
| Po płatności (kod dostępu) | `public/sukces.html` |
| Regulamin, Polityka prywatności | `public/regulamin.html`, `public/polityka-prywatnosci.html` |
| Serwer (Netlify Functions) | `netlify/functions/*.mjs`, wspólne: `netlify/lib/engiboo.mjs` |
| Skrypty | `scripts/setup-stripe.mjs` (produkty i ceny w Stripe), `scripts/dev-server.mjs` (podgląd lokalny) |

**Pakiety (subskrypcja miesięczna):** Start 49 zł (wszystkie tematy i gry, 1 dziecko) ·
Plus 89 zł (+ rozmowy z Boo) · Rodzina 129 zł (+ do 3 dzieci). Za darmo: tematy Zwierzęta i Kolory.
Ceny zmieniasz w `netlify/lib/engiboo.mjs` (PLANS), w `public/index.html` i w regulaminie, potem uruchamiasz `setup-stripe` ponownie.

**Poziomy i gry:**
- **Maluch (4–6 lat)** – ponad 150 słów z obrazkami: Słuchaj i wskaż · Memory (obrazek–obrazek) · Powiedz to!
- **Odkrywca (7–10 lat, A1–A2)** – 80 zdań z gramatyką: Słuchaj i zrozum · Uzupełnij zdanie · Ułóż zdanie ·
  Powiedz zdanie · Ułóż słowo · Memory (angielski–polski). Zdania: `ENGIBOO_SENTENCES` w `public/js/words.js`.

**Głos:** nagrania w `public/audio/` (naturalny głos Gemini TTS „Leda”), lista w `public/js/audio.js`.
Po zmianie słów lub zdań: `GEMINI_API_KEY=… node scripts/make-audio.mjs` (dogrywa tylko brakujące nagrania, wymaga ffmpeg).
Gdy nagrania brak, gra używa głosu urządzenia (rodzic wybiera go w Panelu rodzica).
Nagrania mają wskazówki stylu: żywa intonacja, wyraźna wymowa, pytania z intonacją wznoszącą.
Darmowy klucz Gemini pozwala tylko na ~10 nagrań dziennie na model – do pełnego nagrania (270 klipów) użyj klucza z płatnym planem.

**Głos Boo w rozmowie:** `/api/speak` (Gemini TTS, ten sam głos) czyta odpowiedzi Boo naturalnym głosem – tylko pakiety Plus i Rodzina.

### Jak działa dostęp
1. Rodzic płaci przez Stripe Checkout → `sukces.html` pokazuje **kod dostępu** (np. `ABCD-2345`), zapisany w Stripe przy kliencie.
2. Na innym urządzeniu: Strefa dziecka → 👪 Panel rodzica → e-mail + kod.
3. Serwer wydaje podpisany token (7 dni) i za każdym razem sprawdza w Stripe, czy subskrypcja jest aktywna.
4. Anulowanie, karta, faktury: Panel rodzica → „Zarządzaj subskrypcją” (Stripe Customer Portal).

### Bezpieczeństwo dzieci
- Profil dziecka (imię, poziom, gwiazdki) jest tylko w przeglądarce – nie trafia na serwer.
- Boo (Google Gemini) ma ścisłe zasady: prosty angielski, tematy dla dzieci, nie pyta o dane osobowe,
  przy smutku/zagrożeniu odsyła do rodzica. Rozmowy nie są zapisywane na serwerze.
- Płatności, profile i ustawienia są za „bramką dla rodzica” (działanie matematyczne).

## Uruchomienie na engiboo.pl (Netlify)
1. Netlify → **Add new site → Import from Git** → repozytorium, gałąź z tym kodem, **Base directory: `engiboo`**
   (publish `public` i funkcje ustawia `netlify.toml`).
2. **Environment variables** (Site configuration → Environment variables):

| Zmienna | Skąd |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe → Developers → API keys (najpierw `sk_test_…`, po testach `sk_live_…`) |
| `PRICE_START`, `PRICE_PLUS`, `PRICE_RODZINA`, `STRIPE_PORTAL_CONFIG` | wynik `STRIPE_SECRET_KEY=… npm run setup-stripe` (osobno dla trybu test i live) |
| `GEMINI_API_KEY` | aistudio.google.com → Get API key (płatny plan, aby dane nie były używane do trenowania) |
| `TOKEN_SECRET` | dowolny długi losowy ciąg (min. 32 znaki) |
| `SITE_URL` | `https://engiboo.pl` |

3. Domena: Netlify → Domain management → Add domain `engiboo.pl` → wpisz pokazane rekordy DNS w panelu nazwa.pl.
4. Test: kup pakiet kartą testową `4242 4242 4242 4242` (dowolna przyszła data, dowolny CVC).
5. Start sprzedaży: aktywuj konto Stripe (dane firmy, konto bankowe), uruchom `setup-stripe` z kluczem live i podmień zmienne na live.

### Podgląd lokalny
```bash
cd engiboo
export STRIPE_SECRET_KEY=sk_test_... GEMINI_API_KEY=... TOKEN_SECRET=... PRICE_START=... PRICE_PLUS=... PRICE_RODZINA=... SITE_URL=http://localhost:8888
npm run dev   # http://localhost:8888
```

## Przed startem – do zrobienia
- [ ] Regulamin i Polityka prywatności to wzory – warto, by przejrzał je prawnik (sprzedaż usług cyfrowych konsumentom, AI dla dzieci).
- [ ] Sprawdzić PKD i rozliczenia sprzedaży usług cyfrowych (np. kasa fiskalna / zwolnienie, VAT) – plan marki, sekcja 03.
- [ ] Docelowe logo i maskotka Boo (obecna grafika to robocza propozycja).
- [ ] Rozważyć trwały limit wiadomości do Boo (np. Netlify Blobs) – teraz limit działa w pamięci funkcji.
- [ ] Opcjonalnie: rejestracja znaku Engiboo w UPRP (klasy 41, 9).

## Zrobione
- [x] Sprawdzenie nazwy w TMview/UPRP (brak podobnych znaków, 12.2026)
- [x] Domeny zarejestrowane
- [x] Dane firmy, kontakt, regulamin, polityka prywatności
