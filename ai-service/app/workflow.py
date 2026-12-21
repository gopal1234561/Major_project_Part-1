import os
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from .agents import TASKS, run_agent
from .research import search


class State(TypedDict, total=False):
    startup: dict
    sources: list[dict]
    warnings: list[str]
    mode: str
    market_research: dict
    pricing_strategy: dict
    lean_canvas: dict
    go_to_market: dict
    summary: dict


def node_for(section):
    def consult(state):
        sources = state["sources"]
        warnings = state["warnings"]
        if state["mode"] == "ai" and section in ("market_research", "pricing_strategy"):
            added, warning = search(state["startup"], section, sources)
            sources = sources + added
            if warning and warning not in warnings:
                warnings = warnings + [warning]
        update = {"sources": sources, "warnings": warnings}
        update[section] = run_agent(section, {**state, **update})
        return update
    return consult


def build_graph():
    graph = StateGraph(State)
    previous = START
    for section in TASKS:
        name = "generate_" + section
        graph.add_node(name, node_for(section))
        graph.add_edge(previous, name)
        previous = name
    graph.add_edge(previous, END)
    return graph.compile()


workflow = build_graph()


def mode():
    return "ai" if os.getenv("GROQ_API_KEY", "").strip() else "demo"


def events(startup):
    state = {"startup": startup, "mode": mode(), "sources": [], "warnings": []}
    yield {"stage": "market_research"}
    steps = list(TASKS)
    for index, update in enumerate(workflow.stream(state.copy(), stream_mode="updates")):
        state.update(next(iter(update.values())))
        if index + 1 < len(steps):
            yield {"stage": steps[index + 1]}
    if not all(section in state for section in TASKS):
        raise RuntimeError("Incomplete workflow")
    yield {"report": state}
