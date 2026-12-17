import { Router } from "express";
const router = Router();
const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

router.post("/", async (req, res) => {
  const { idea, industry = "Not specified", market = "Not specified", budget = "Not specified" } = req.body || {};
  if (typeof idea !== "string" || idea.trim().length < 20) {
    return res.status(400).json({ error: "Please describe your startup idea in at least 20 characters." });
  }
  try {
    const response = await fetch(`${AI_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea: idea.trim(), industry, market, budget })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json(data);
    return res.json(data);
  } catch (error) {
    console.error("AI service request failed:", error.message);
    return res.status(503).json({ error: "AI service is unavailable. Start the Python service and try again." });
  }
});
export default router;