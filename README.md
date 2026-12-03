# BriefReady

BriefReady converts incomplete client project requests into structured, editable briefs. The application separates confirmed requirements, unclear language, missing information, and prioritized client questions.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- Lucide React icons
- Python FastAPI + Pydantic
- Rule-based fallback analysis; no client requests are persisted

## Run locally

Terminal 1 — frontend:

```powershell
npm install
npm run dev
```

Open http://localhost:3000

Terminal 2 — backend:

```powershell
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

API documentation is at http://localhost:8000/docs.

## Configuration

Copy `.env.example` to `.env.local` for frontend configuration. Backend secrets must remain server-side environment variables and must never use a `NEXT_PUBLIC_` prefix.

- `NEXT_PUBLIC_API_URL`: frontend API base URL (default: `http://localhost:8000`)
- `LLM_API_KEY`: optional server-side key for future/provider-configurable LLM integration
- `LLM_PROVIDER`: optional provider identifier

## Analysis safety

Confirmed findings include evidence quoted from the original request. Vague expressions are separated from facts. Unknown brief fields use `To be confirmed`. AI-assisted or rule-based findings require human review and are not represented as guaranteed interpretations.

## Verify

```powershell
npm run build
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Then test `GET http://localhost:8000/health` and `POST http://localhost:8000/api/analyze` with a JSON body containing `text`.
