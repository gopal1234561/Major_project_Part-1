import json
import os
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage

def _llm():
    key = os.getenv("GROQ_API_KEY")
    if not key:
        return None
    return ChatGroq(api_key=key, model=os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"), temperature=0.2)

def run_agent(role: str, task: str, context: dict, sources: list[dict]) -> str:
    model = _llm()
    if model is None:
        return (
            f"Demo mode — configure GROQ_API_KEY to generate an AI-backed {role} analysis.\n\n"
            f"Initial considerations: validate customer pain points, interview target users, "
            f"compare existing alternatives, and test assumptions with a small pilot.\n\n"
            f"Task: {task}"
        )
    prompt = {
        "startup_context": context,
        "research_sources": sources,
        "task": task,
        "instruction": "Be specific and practical. Separate evidence from assumptions. Do not invent market statistics or claim unsupported facts. Return clear headings and actionable bullets."
    }
    result = model.invoke([
        SystemMessage(content=f"You are the {role} specialist in a startup strategy consulting team."),
        HumanMessage(content=json.dumps(prompt, ensure_ascii=False))
    ])
    return result.content if isinstance(result.content, str) else str(result.content)