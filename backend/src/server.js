import "dotenv/config";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { fileURLToPath } from "node:url";
import { openStore } from "./storage.js";
import { installAuth } from "./auth.js";
import routes, { health } from "./routes/analyze.js";

const app = express();
const port = Number(process.env.PORT || 5000);
const store = await openStore().catch(() => {
  console.error("Cannot open storage. Check MONGODB_URI or DATA_DIR.");
  process.exit(1);
});
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; font-src 'self' data:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  next();
});
app.use(
  "/api",
  rateLimit({ windowMs: 60000, limit: 240 }),
  express.json({ limit: "48kb" }),
  (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
);
app.get("/api/health", health);
installAuth(app, store);
app.use("/api", routes(store));
app.use(
  express.static(
    fileURLToPath(new URL("../../frontend/dist", import.meta.url)),
  ),
);
app.use((err, _req, res, _next) => {
  const status = [400, 413].includes(err.status) ? err.status : 500;
  res
    .status(status)
    .json({
      error:
        status === 500 ? "Unable to process request." : "Invalid request body.",
    });
});
const server = app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log(`VentureMind AI at http://127.0.0.1:${server.address().port}`),
);
