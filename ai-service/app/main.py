import json
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse

from .agents import GenerationError
from .models import Startup
from .workflow import events, mode

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
app = FastAPI(title="VentureMind AI")


@app.get("/health")
def health():
    return {"status": "ok", "mode": mode(), "web": mode() == "ai" and bool(os.getenv("TAVILY_API_KEY"))}


def stream(startup):
    try:
        for event in events(startup):
            yield json.dumps(event) + "\n"
    except GenerationError as exc:
        yield json.dumps({"error": str(exc)}) + "\n"
    except Exception:
        yield json.dumps({"error": "Analysis interrupted. Restart the service and retry."}) + "\n"


@app.post("/analyze")
def analyze(payload: Startup, progress: bool = False):
    startup = payload.model_dump()
    if progress:
        return StreamingResponse(stream(startup), media_type="application/x-ndjson")
    try:
        return list(events(startup))[-1]["report"]
    except GenerationError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
