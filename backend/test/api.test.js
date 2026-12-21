import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

test("API validates input, stores reports, isolates accounts and revokes sessions", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "venturemind-"));
  const mock = createServer((req, res) => {
    if (req.url === "/health") return res.end('{"mode":"demo"}');
    res.write('{"stage":"market_research"}\n');
    res.end(
      '{"report":{"summary":{"executive_summary":"Ready"},"sources":[]}}\n',
    );
  }).listen(0, "127.0.0.1");
  await once(mock, "listening");
  const port = mock.address().port;
  const child = spawn(process.execPath, ["src/server.js"], {
    env: {
      ...process.env,
      PORT: "0",
      MONGODB_URI: "",
      SECURE_COOKIE: "false",
      DATA_DIR: folder,
      AI_SERVICE_URL: "http://127.0.0.1:" + port,
    },
  });
  t.after(async () => {
    mock.close();
    child.kill();
    await rm(folder, { recursive: true, force: true });
  });
  const [line] = await once(child.stdout, "data");
  const base = line.toString().trim().split(" ").pop() + "/api/";
  function request(path, cookie = "", body) {
    return fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  const session = async (path, body) =>
    (await request(path, "", body)).headers.get("set-cookie").split(";")[0];
  const login = { email: "test@example.com", password: "only-for-unit-tests" };
  const a = await session("register", login);
  const b = await session("session");
  assert.equal((await request("projects")).status, 401);
  assert.equal((await request("analyze", a, { idea: "short" })).status, 400);
  const reply = await request("analyze", a, {
    idea: "Sell produce directly to local restaurants.",
  });
  assert.equal(reply.status, 202);
  const { id, projectId } = await reply.json();
  for (let attempt = 0; attempt < 50; attempt++) {
    const info = await (await request("analyze/" + id + "/status", a)).json();
    if (info.status === "completed") break;
    await delay(40);
  }
  for (const path of [
    "projects/" + projectId,
    "analyze/" + id + "/status",
    "reports/" + id,
    "sources/" + id,
  ]) {
    assert.equal((await request(path, a)).status, 200);
    assert.equal((await request(path, b)).status, 404);
  }
  await request("logout", a, {});
  assert.equal((await request("reports/" + id, a)).status, 401);
  const again = await session("login", login);
  assert.equal(
    (await (await request("projects", again)).json())[0].id,
    projectId,
  );
});
