import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

// One process for local development. Atomic renames keep unfinished writes invisible.
export async function openStore() {
  if (process.env.MONGODB_URI) {
    const client = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "venturemind");
    await db.collection("projects").createIndex({ owner: 1, created: -1 });
    return {
      get: (table, id) => db.collection(table).findOne({ _id: id }),
      insert: (table, id, value) =>
        db.collection(table).insertOne({ ...value, _id: id }),
      put: (table, id, value) =>
        db.collection(table).replaceOne({ _id: id }, value, { upsert: true }),
      list: (owner) =>
        db
          .collection("projects")
          .find({ owner })
          .sort({ created: -1 })
          .toArray(),
    };
  }

  const root = process.env.DATA_DIR || ".data";
  for (const table of ["users", "projects", "analyses"]) {
    await mkdir(join(root, table), { recursive: true, mode: 0o700 });
  }
  function file(table, id) {
    if (!/^[a-f0-9-]{36,64}$/.test(id)) throw new Error("Invalid record ID");
    return join(root, table, id + ".json");
  }
  async function get(table, id) {
    try {
      return JSON.parse(await readFile(file(table, id), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return null;
    }
  }
  return {
    get,
    insert: (table, id, value) =>
      writeFile(file(table, id), JSON.stringify(value), {
        flag: "wx",
        mode: 0o600,
      }),
    async put(table, id, value) {
      const path = file(table, id);
      const tmp = path + "." + randomUUID();
      await writeFile(tmp, JSON.stringify(value), { mode: 0o600 });
      await rename(tmp, path);
    },
    async list(owner) {
      const names = await readdir(join(root, "projects"));
      const projects = await Promise.all(
        names
          .filter((n) => n.endsWith(".json"))
          .map((name) => get("projects", name.slice(0, -5))),
      );
      return projects
        .filter((p) => p?.owner === owner)
        .sort((a, b) => b.created.localeCompare(a.created));
    },
  };
}
