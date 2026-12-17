from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .workflow import run_strategy

app = FastAPI(title="VentureMind AI Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://localhost:5000"], allow_methods=["*"], allow_headers=["*"])

class AnalysisRequest(BaseModel):
    idea: str = Field(min_length=20, max_length=5000)
    industry: str = "Not specified"
    market: str = "Not specified"
    budget: str = "Not specified"

@app.get("/health")
def health():
    return {"status": "ok", "service": "venturemind-ai"}

@app.post("/analyze")
def analyze(payload: AnalysisRequest):
    try:
        return run_strategy(payload.model_dump())
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Strategy generation failed: {exc}") from exc
