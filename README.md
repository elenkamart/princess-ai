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
