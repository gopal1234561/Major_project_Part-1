from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


Short = Annotated[str, StringConstraints(max_length=180)]
Line = Annotated[str, StringConstraints(min_length=1, max_length=750)]
Points = Annotated[list[Line], Field(min_length=1, max_length=5)]


class Startup(Record):
    idea: str = Field(min_length=20, max_length=5000)
    name: Short = ""
    product: Short = ""
    industry: Short = ""
    market: Short = ""
    location: Short = ""
    model: Short = ""
    budget: Short = ""
    goal: Short = ""


class Market(Record):
    overview: Line
    customers: Line
    competitors: Points
    opportunities: Points
    risks: Points
    evidence_ids: list[int] = Field(max_length=6)


class Tier(Record):
    name: Line
    price: Line
    offer: Line


class Pricing(Record):
    model: Line
    rationale: Line
    tiers: list[Tier] = Field(min_length=1, max_length=4)
    experiment: Line
    evidence_ids: list[int] = Field(max_length=6)


class Canvas(Record):
    problem: Line
    customer_segments: Line
    unique_value_proposition: Line
    solution: Line
    channels: Line
    revenue_streams: Line
    cost_structure: Line
    key_metrics: Line
    unfair_advantage: Line


class Phase(Record):
    objective: Line
    action: Line
    metric: Line


class Launch(Record):
    validation: Phase
    launch: Phase
    acquisition: Phase
    growth: Phase


class Summary(Record):
    executive_summary: Line
    assumptions_to_check: Points
    next_steps: Points


class Source(Record):
    id: int
    agent: Literal["market_research", "pricing_strategy"]
    title: Line
    url: str
    excerpt: str
    retrieved_at: str
