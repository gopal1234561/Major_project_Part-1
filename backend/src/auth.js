import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

const derive = promisify(scrypt);
const digest = (s) => createHash("sha256").update(s).digest("hex");
const token = () => randomBytes(32).toString("hex");
const lifetime = 7 * 86400000;
const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.SECURE_COOKIE === "true",
  path: "/api",
};
const credentials = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  password: z.string().min(10).max(128),
});

export function installAuth(app, store) {
  app.use("/api", async (req, res, next) => {
    if (req.method === "POST" && !req.is("application/json")) {
      return res.status(415).json({ error: "Send JSON." });
    }
    const raw = req.headers.cookie?.match(
      /(?:^|; *)vm=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    const session = raw && (await store.get("users", digest(raw)));
    if (session?.expires > Date.now()) {
      req.owner = session.owner;
      req.email = session.email;
      req.sessionId = digest(raw);
    }
    next();
  });

  async function start(res, owner, email = null) {
    const secret = token();
    await store.put("users", digest(secret), {
      owner,
      email,
      expires: Date.now() + lifetime,
    });
    res.cookie("vm", secret, { ...cookie, maxAge: lifetime });
  }

  app.get("/api/session", async (req, res) => {
    if (!req.owner) await start(res, token());
    res.json({ email: req.email || null });
  });
  app.post("/api/logout", async (req, res) => {
    if (req.sessionId) await store.put("users", req.sessionId, { expires: 0 });
    await start(res, token());
    res.json({ email: null });
  });
  app.post(
    ["/api/register", "/api/login"],
    rateLimit({ windowMs: 60000, limit: 10 }),
    async (req, res) => {
      const input = credentials.safeParse(req.body);
      if (!input.success)
        return res
          .status(400)
          .json({
            error: "Enter a valid email and a password of 10–128 characters.",
          });
      const { email, password } = input.data;
      const key = digest("user:" + email);
      const registering = req.path === "/api/register";
      const user = await store.get("users", key);
      const salt = user?.salt || token();
      const hash = await derive(password, salt, 64);
      let owner = user?.owner;
      if (registering) {
        owner = token();
        try {
          await store.insert("users", key, {
            owner,
            salt,
            hash: hash.toString("hex"),
          });
        } catch (e) {
          if (!["EEXIST", 11000].includes(e.code)) throw e;
          return res
            .status(409)
            .json({ error: "Email already registered. Sign in instead." });
        }
      } else if (
        !user ||
        !timingSafeEqual(hash, Buffer.from(user.hash, "hex"))
      ) {
        return res.status(401).json({ error: "Incorrect email or password." });
      }
      if (req.sessionId)
        await store.put("users", req.sessionId, { expires: 0 });
      await start(res, owner, email);
      res.json({ email });
    },
  );
  app.use("/api", (req, res, next) => {
    if (!req.owner)
      return res
        .status(401)
        .json({ error: "Session expired. Refresh this page." });
    next();
  });
}
