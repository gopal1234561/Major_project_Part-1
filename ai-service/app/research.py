import os
import requests

def search_web(query: str, limit: int = 5) -> list[dict]:
    """Retrieve public web context with Tavily when configured; never fabricate citations."""
    key = os.getenv("TAVILY_API_KEY")
    if not key:
        return []
    try:
        response = requests.post(
            "https://api.tavily.com/search",
            json={"api_key": key, "query": query, "search_depth": "basic", "max_results": limit},
            timeout=20,
        )
        response.raise_for_status()
        return [
            {"title": item.get("title", ""), "url": item.get("url", ""), "content": item.get("content", "")}
            for item in response.json().get("results", [])
        ]
    except requests.RequestException:
        return []