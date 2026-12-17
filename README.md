# VentureMind AI
### An Autonomous AI Consulting System for Startup Strategy and Business Intelligence

VentureMind AI converts an early-stage startup idea into a structured strategy using a coordinated multi-agent workflow.

## Architecture

```text
React + Vite frontend
        |
        v
Node.js + Express REST API (:5000)
        |
        v
Python FastAPI AI service (:8000)
        |
        v
LangGraph orchestration
  |          |          |          |
Market     Pricing    Lean       Go-to-
Research   Strategy   Canvas     Market
        |
        v
Consolidated strategy report
```

- **Frontend:** React, Vite, responsive CSS.
- **Backend:** Node.js, Express, request validation and API proxy.
- **AI service:** Python, FastAPI and LangGraph.
- **LLM:** Groq API (optional; configure a key to enable generated analysis).
- **Web research:** Tavily Search API (optional; source links are returned when configured).

## Repository structure

```text
backend/
  src/server.js
  src/routes/analyze.js
  package.json
ai-service/
  app/main.py
  app/agents.py
  app/research.py
  app/workflow.py
  requirements.txt
frontend/
  index.html
  src/main.jsx
  src/App.jsx
  src/styles.css
  package.json
```

## Prerequisites

- Node.js 18 or later
- Python 3.10 or later
- npm
- Optional API keys: Groq and Tavily

## Run locally

### 1. Start the AI service

```bash
cd ai-service
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and add your keys if available:

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
TAVILY_API_KEY=your_tavily_api_key
```

Start FastAPI:

```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Start the Express backend

Open a second terminal:

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`, then run:

```bash
npm install
npm run dev
```

The API health endpoint is `http://localhost:5000/api/health`.

### 3. Start the React frontend

Open a third terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## API

- `GET /api/health` — Express health check.
- `POST /api/analyze` — accepts `idea` (minimum 20 characters), `industry`, `market`, and `budget`.
- `GET /health` — FastAPI health check.
- `POST /analyze` — runs the multi-agent workflow.

Example request body:

```json
{
  "idea": "A platform that helps small farmers sell produce directly to local restaurants.",
  "industry": "Agriculture technology",
  "market": "India",
  "budget": "INR 5 lakh"
}
```

## Important notes

- Without `GROQ_API_KEY`, the application runs in clearly labelled demo mode; it does not pretend placeholder text is a live AI result.
- Without `TAVILY_API_KEY`, the strategy workflow runs without live web research sources.
- AI-generated suggestions are not verified market facts. Validate assumptions with customer interviews and reliable sources before making business decisions.
- This starter implementation does not yet persist user accounts or reports to MongoDB. Database persistence, authentication, deployment, automated tests and production security hardening are planned next steps.

## Development status

Initial end-to-end application scaffold: frontend form/dashboard, Express API, FastAPI service, LangGraph agent workflow, optional Groq and Tavily integrations, and Markdown report export.
