import { randomUUID } from "node:crypto";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

const ai = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";
const short = z.string().trim().max(180).default("");
const Startup = z
  .object({
    idea: z.string().trim().min(20).max(5000),
    name: short,
    product: short,
    industry: short,
    market: short,
    location: short,
    model: short,
    budget: short,
    goal: short,
  })
  .strict();
const uuid = z.string().uuid();
const now = () => new Date().toISOString();
const active = new Set();

export async function health(_req, res) {
  try {
    const reply = await fetch(ai + "/health", {
      signal: AbortSignal.timeout(4000),
    });
    if (!reply.ok) throw new Error();
    res.json(await reply.json());
  } catch {
    res
      .status(503)
      .json({ error: "AI service offline. Start FastAPI on port 8000." });
  }
}

async function run(store, job, startup) {
  const save = () => store.put("analyses", job.id, job);
  try {
    const response = await fetch(ai + "/analyze?progress=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(startup),
      signal: AbortSignal.timeout(390000),
    });
    if (!response.ok) throw new Error();
    let buffer = "";
    for await (const chunk of response.body.pipeThrough(
      new TextDecoderStream(),
    )) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const event = JSON.parse(line);
        if (event.error) {
          job.error = event.error;
          throw new Error();
        }
        if (event.stage) {
          job.stage = event.stage;
          await save();
        } else if (event.report?.summary) {
          Object.assign(job, {
            report: event.report,
            status: "completed",
            completed: now(),
          });
          await save();
          return;
        }
      }
    }
    throw new Error();
  } catch {
    delete job.report;
    job.status = "failed";
    job.completed = now();
    job.error ||= "Analysis interrupted. Check FastAPI on port 8000 and retry.";
    await save();
  } finally {
    active.delete(job.id);
  }
}

export default function router(store) {
  const api = Router();
  const limit = rateLimit({
    windowMs: 60000,
    limit: 10,
    message: { error: "Wait one minute before trying again." },
  });
  async function find(table, id, owner) {
    const record = uuid.safeParse(id).success && (await store.get(table, id));
    if (!record || record.owner !== owner) return null;
    if (record.status === "running" && !active.has(id)) {
      record.status = "failed";
      record.error = "The server restarted. Retry the analysis.";
    }
    return record;
  }
  const missing = (res) =>
    res.status(404).json({ error: "Record unavailable." });
  async function create(owner, body) {
    const result = Startup.safeParse(body);
    if (!result.success) return null;
    const project = {
      id: randomUUID(),
      owner,
      startup: result.data,
      created: now(),
    };
    await store.insert("projects", project.id, project);
    return project;
  }
  const invalid = (res) =>
    res
      .status(400)
      .json({
        error:
          "Describe the idea in 20–5,000 characters. Limit other fields to 180 characters.",
      });
  api.post("/projects", limit, async (req, res) => {
    const project = await create(req.owner, req.body);
    if (!project) return invalid(res);
    res.status(201).json({ id: project.id });
  });
  api.get("/projects", async (req, res) => {
    const projects = await store.list(req.owner);
    res.json(
      projects.map(({ id, startup, created, analysisId }) => ({
        id,
        startup,
        created,
        analysisId,
      })),
    );
  });
  api.get("/projects/:id", async (req, res) => {
    const p = await find("projects", req.params.id, req.owner);
    if (!p) return missing(res);
    res.json({
      id: p.id,
      startup: p.startup,
      created: p.created,
      analysisId: p.analysisId,
    });
  });
  api.post("/analyze", limit, async (req, res) => {
    const id = req.body?.projectId;
    const project =
      id === undefined
        ? await create(req.owner, req.body)
        : await find("projects", id, req.owner);
    if (!project) return id === undefined ? invalid(res) : missing(res);
    const job = {
      owner: req.owner,
      id: randomUUID(),
      projectId: project.id,
      status: "running",
      stage: "validation",
      started: now(),
    };
    project.analysisId = job.id;
    await store.put("analyses", job.id, job);
    active.add(job.id);
    try {
      await store.put("projects", project.id, project);
    } catch (error) {
      active.delete(job.id);
      throw error;
    }
    run(store, job, project.startup).catch(() =>
      console.error("Could not save analysis", job.id),
    );
    res.status(202).json({ id: job.id, projectId: project.id });
  });
  api.get("/analyze/:id/status", async (req, res) => {
    const job = await find("analyses", req.params.id, req.owner);
    if (!job) return missing(res);
    const { status, stage, started, completed, error } = job;
    res.json({ status, stage, started, completed, error });
  });
  api.get(["/reports/:id", "/sources/:id"], async (req, res) => {
    const job = await find("analyses", req.params.id, req.owner);
    if (!job) return missing(res);
    if (!job.report)
      return res
        .status(409)
        .json({ error: job.error || "Report still in progress." });
    res.json(
      req.path.startsWith("/sources/") ? job.report.sources : job.report,
    );
  });
  return api;
}
