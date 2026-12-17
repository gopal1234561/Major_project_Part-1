from typing import TypedDict
from langgraph.graph import StateGraph, END
from .agents import run_agent
from .research import search_web

class StrategyState(TypedDict, total=False):
    startup: dict
    sources: list[dict]
    research: str
    pricing: str
    canvas: str
    go_to_market: str
    report: dict

def market_research(state: StrategyState):
    startup = state["startup"]
    sources = search_web(f"{startup['industry']} {startup['market']} competitors customer trends startup")
    research = run_agent("Market Research Analyst", "Identify target customers, customer pain points, competitor categories, market assumptions, and validation experiments.", startup, sources)
    return {"sources": sources, "research": research}

def pricing_strategy(state: StrategyState):
    text = run_agent("Pricing Strategist", "Recommend a pricing model, possible tiers, value metric, pricing experiments, and cost considerations. Do not invent exact market prices.", state["startup"], state.get("sources", []))
    return {"pricing": text}

def lean_canvas(state: StrategyState):
    context = {**state["startup"], "research": state.get("research", ""), "pricing": state.get("pricing", "")}
    text = run_agent("Lean Canvas Specialist", "Create the nine Lean Canvas blocks: problem, customer segments, unique value proposition, solution, channels, revenue streams, cost structure, key metrics, and unfair advantage. Mark assumptions.", context, state.get("sources", []))
    return {"canvas": text}

def go_to_market(state: StrategyState):
    context = {**state["startup"], "research": state.get("research", ""), "pricing": state.get("pricing", ""), "lean_canvas": state.get("canvas", "")}
    text = run_agent("Go-to-Market Strategist", "Create a 90-day go-to-market plan with target segment, positioning, channels, launch experiments, milestones, and KPIs.", context, state.get("sources", []))
    return {"go_to_market": text}

def compile_report(state: StrategyState):
    return {"report": {
        "market_research": state.get("research", ""),
        "pricing_strategy": state.get("pricing", ""),
        "lean_canvas": state.get("canvas", ""),
        "go_to_market": state.get("go_to_market", ""),
        "disclaimer": "AI-generated strategic guidance. Validate assumptions with customers and reliable market data."
    }}

graph = StateGraph(StrategyState)
graph.add_node("market_research", market_research)
graph.add_node("pricing_strategy", pricing_strategy)
graph.add_node("lean_canvas", lean_canvas)
graph.add_node("go_to_market", go_to_market)
graph.add_node("compile_report", compile_report)
graph.set_entry_point("market_research")
graph.add_edge("market_research", "pricing_strategy")
graph.add_edge("pricing_strategy", "lean_canvas")
graph.add_edge("lean_canvas", "go_to_market")
graph.add_edge("go_to_market", "compile_report")
graph.add_edge("compile_report", END)
strategy_app = graph.compile()

def run_strategy(payload: dict) -> dict:
    startup = {
        "idea": payload["idea"],
        "industry": payload.get("industry", "Not specified"),
        "target_market": payload.get("market", "Not specified"),
        "budget": payload.get("budget", "Not specified"),
    }
    state = strategy_app.invoke({"startup": startup, "sources": []})
    return {"startup": startup, **state["report"], "sources": state.get("sources", [])}