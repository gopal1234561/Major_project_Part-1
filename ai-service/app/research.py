import os
from datetime import datetime, timezone
from urllib.parse import urlsplit

import httpx

from .models import Source


def search(startup, agent, previous):
    """Keep short, relevant excerpts from distinct public search results."""
    key = os.getenv("TAVILY_API_KEY")
    if not key:
        return [], "Web search is off. No Tavily key is configured."
    subject = " ".join(filter(None, [startup["industry"], startup["product"],
                                     startup["market"], startup["location"]]))
    if not subject:
        return [], "Add a product, industry, customer or location for web research."
    intent = ("competitors customer needs industry trends" if agent == "market_research"
              else "competitor pricing fees plans official prices")
    try:
        res = httpx.post(
            "https://api.tavily.com/search",
            headers={"Authorization": f"Bearer {key}"},
            json={"query": f"{subject[:300]} {intent}", "max_results": 6,
                  "search_depth": "basic"}, timeout=12,
        )
        res.raise_for_status()
        items = res.json()["results"]
        if not isinstance(items, list):
            raise ValueError()
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return [], f"Search failed for {agent.replace('_', ' ')}. Check the Tavily key and quota."
    seen = {item["url"] for item in previous}
    results = []
    for item in items:
        try:
            url = item["url"].strip()
            parts = urlsplit(url)
            excerpt = " ".join(item["content"].split())[:650]
            if (parts.scheme not in ("http", "https") or not parts.hostname
                    or parts.username or url in seen or len(url) > 1500
                    or len(excerpt) < 40 or not float(item["score"]) >= 0.4):
                continue
            source = Source(id=len(previous) + len(results) + 1, agent=agent,
                            title=(str(item.get("title") or "").strip() or parts.hostname)[:180],
                            url=url, excerpt=excerpt,
                            retrieved_at=datetime.now(timezone.utc).isoformat())
            results.append(source.model_dump())
            seen.add(url)
            if len(results) == 3:
                break
        except (ValueError, TypeError, KeyError, AttributeError):
            continue
    return results, "" if results else f"No new relevant sources for {agent.replace('_', ' ')}."
