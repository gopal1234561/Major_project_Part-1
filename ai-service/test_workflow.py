import json
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from app.agents import TASKS
from app.main import app


class AnalysisTests(unittest.TestCase):
    def setUp(self):
        keys = patch.dict(os.environ, GROQ_API_KEY="", TAVILY_API_KEY="")
        keys.start()
        self.addCleanup(keys.stop)
        self.client = TestClient(app)
        self.payload = {"idea": "Reserve produce from farmers for restaurants.",
                        "market": "Chefs", "location": "Hyderabad"}

    def test_validation(self):
        for bad in [{"idea": " " * 40}, {"idea": "x" * 5001}, {**self.payload, "market": 1}]:
            self.assertEqual(self.client.post("/analyze", json=bad).status_code, 422)

    @patch("httpx.post", side_effect=AssertionError("Unexpected external call"))
    def test_demo_stream(self, _):
        response = self.client.post("/analyze?progress=true", json=self.payload)
        events = [json.loads(line) for line in response.iter_lines()]
        self.assertEqual([e["stage"] for e in events[:-1]], list(TASKS))
        report = events[-1]["report"]
        self.assertEqual(report["mode"], "demo")
        self.assertEqual(report["sources"], [])
        self.assertEqual(len(report["lean_canvas"]), 9)
        self.assertIn("Chefs", report["lean_canvas"]["customer_segments"])
        self.assertEqual(len(report["go_to_market"]), 4)

    def test_provider_contract_and_retrieval(self):
        fixture = self.client.post("/analyze", json=self.payload).json()
        os.environ.update(GROQ_API_KEY="fake", TAVILY_API_KEY="fake")
        sections = iter(TASKS)
        queries = []
        def provider(url, **kwargs):
            request = httpx.Request("POST", url)
            def reply(data):
                return httpx.Response(200, request=request, json=data)
            if "tavily" in url:
                queries.append(kwargs["json"]["query"])
                item = dict(title="Example", url="https://example.org/plan",
                            content="An example commercial plan for testing retrieval.", score=0.9)
                return reply({"results": [item, item, {**item, "url": "javascript:bad"},
                                          {**item, "url": "https://example.org/low", "score": 0.1}]})
            section = next(sections)
            messages = kwargs["json"]["messages"]
            if section == "pricing_strategy":
                self.assertIn("market_research", json.loads(messages[1]["content"]))
            result = fixture[section]
            if "evidence_ids" in result:
                result["evidence_ids"] = [1]
            return reply({"choices": [{"message": {"content": json.dumps(result)}}]})
        with patch("httpx.post", side_effect=provider):
            report = self.client.post("/analyze", json=self.payload).json()
        self.assertEqual(report["mode"], "ai")
        self.assertEqual(len(report["sources"]), 1)
        self.assertEqual(len(set(queries)), 2)
        self.assertEqual(report["pricing_strategy"]["evidence_ids"], [1])

    def test_provider_error_is_safe(self):
        os.environ["GROQ_API_KEY"] = "fake"
        denied = httpx.Response(401, request=httpx.Request("POST", "https://example.org"), text="secret")
        with patch("httpx.post", return_value=denied):
            reply = self.client.post("/analyze", json=self.payload)
        self.assertEqual(reply.status_code, 502)
        self.assertNotIn("secret", reply.text)

    def test_unknown_citation_retried_and_rejected(self):
        market = self.client.post("/analyze", json=self.payload).json()["market_research"]
        market["evidence_ids"] = [99]
        os.environ["GROQ_API_KEY"] = "fake"
        response = httpx.Response(200, request=httpx.Request("POST", "https://example.org"),
                                  json={"choices": [{"message": {"content": json.dumps(market)}}]})
        with patch("httpx.post", return_value=response) as mock, patch("app.agents.time.sleep"):
            reply = self.client.post("/analyze", json=self.payload)
        self.assertEqual(reply.status_code, 502)
        self.assertEqual(mock.call_count, 2)
