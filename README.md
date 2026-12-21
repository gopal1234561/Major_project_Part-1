# VentureMind AI

VentureMind AI turns a startup brief into a market assessment, pricing experiments, a nine-block Lean Canvas and a 90-day launch plan. A synthesis step checks the sections against one another and suggests next steps.

## Start on Linux

Use Python 3.12–3.14 with venv support, Node.js 18+ (22 or newer recommended), npm and Bash. From the repository root, run:

```bash
bash run.sh
```

Open [VentureMind AI](http://127.0.0.1:5000) after both servers start. Select **Use example**, then **Generate strategy**. Try **Projects** to reopen a report. **Print / PDF** and **Markdown** include all sections, even when just one tab is visible. Press Ctrl+C in the terminal to stop both services.

The launcher uses or creates `ai-service/.venv`, installs dependencies there, creates `ai-service/.env` only if absent, builds React and serves it through Express. It runs npm ci in each Node project, replacing installed node_modules with the versions in the lockfiles. Package downloads require internet access. The demo itself runs locally.

If you previously edited the dependency pins, inspect `git diff -- ai-service/requirements.txt`. To preserve a local edit before updating from GitHub, run `git stash push -m "old dependency pins" -- ai-service/requirements.txt` from the repository root. Then use `git pull --ff-only origin main`. The updated file replaces the old LangChain and Pydantic pins.

## Run modes and privacy

| Configuration in ai-service/.env | Behaviour |
| --- | --- |
| Both keys blank | Labelled demo with deterministic planning exercises. No external inference or search. |
| GROQ_API_KEY | Five structured generations, one per specialist and one for synthesis. No live evidence without search. |
| GROQ_API_KEY and TAVILY_API_KEY | Market and pricing searches, filtering, deduplication, timestamped excerpts and evidence IDs. |

Leave unused values empty. A placeholder string counts as a configured credential. Edit the local file and restart the launcher after changing configuration. Use a Groq chat model that supports JSON object output. The model is configurable with GROQ_MODEL. Never commit credentials.

In AI mode the startup brief, prior sections and selected excerpts go to Groq. Tavily queries use product, industry, target customers and location. Provide at least one of those fields to enable retrieval. Search failures produce a warning. Model errors fail the run rather than substituting demo content. Excerpts can be incomplete or inaccurate. Review the linked pages before relying on any claim. Evidence checks verify ID membership only.

## Data and accounts

Sign in or register **before** analyzing to keep your projects across sessions. Guest access uses a browser cookie that expires after seven days. Signing in replaces the guest session. Download guest reports first. Expired sessions do not automatically purge stored records.

By default, the backend stores private JSON files under `backend/.data`. To use MongoDB, copy `backend/.env.example` to `backend/.env` and set MONGODB_URI and MONGODB_DB. Restart the launcher. Existing local records are separate and do not migrate automatically. Projects reference their latest analysis. Each analysis embeds the report, agent outputs and sources. The users collection holds account and session records. Passwords use salted scrypt hashes. The API checks project ownership for reads and analysis requests.

This is a local, single-API-process application. Running jobs are interrupted on restart. Keep FastAPI on loopback. Before any public deployment, configure HTTPS, secure cookies, a private database, a retention policy, production monitoring and a durable worker queue. The current account system has no email verification or recovery. Avoid entering sensitive ideas on shared lab computers.

## Architecture and development

- React/Vite renders the brief, status, results and export controls.
- Express validates input, maintains sessions, persists records and reads newline-delimited progress events from FastAPI.
- FastAPI validates the startup with Pydantic. LangGraph runs market research, pricing, Lean Canvas, launch planning and synthesis sequentially. Groq and Tavily use server-side HTTP requests.
- Python modules under `ai-service/app` separate schemas, retrieval, prompts, demo content and workflow orchestration.

For hot reloading, run these in separate terminals from the repository root after the launcher has installed dependencies and stopped:

```bash
(cd ai-service && .venv/bin/python -m uvicorn app.main:app --reload --port 8000)
(cd backend && npm run dev)
(cd frontend && npm run dev)
```

Open the Vite address. Its /api proxy targets port 5000. FastAPI documentation is available at [localhost:8000/docs](http://127.0.0.1:8000/docs).

## API

Use JSON bodies for POST requests. Keep the cookie from GET /api/session, registration or login. A brief requires an idea of 20–5,000 characters. Optional strings up to 180 characters each are name, industry, product, market, location, model, budget and goal.

| Method and route | Result |
| --- | --- |
| GET /api/health | FastAPI availability and generation mode |
| GET /api/session | Start a guest session or return the current account |
| POST /api/register, /api/login, /api/logout | Email and password for registration/login, empty JSON object for logout |
| POST /api/projects | Store a brief |
| GET /api/projects, /api/projects/:id | List or read the current owner's projects |
| POST /api/analyze | Send a brief or an object with projectId. Returns HTTP 202 with analysis id and projectId |
| GET /api/analyze/:id/status | Stage and running, completed or failed status |
| GET /api/reports/:id, /api/sources/:id | Read the complete analysis or supporting sources by analysis id |

## Verification

```bash
(cd ai-service && .venv/bin/python -m unittest -v)
(cd backend && npm test)
(cd frontend && npm run build)
```

Tests cover demo generation, validation, search filtering, mocked provider responses, rejection of invalid evidence IDs, report access and session revocation. Live API calls require your own credentials and may incur charges.
