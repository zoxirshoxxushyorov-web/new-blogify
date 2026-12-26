// Vercel'da: Upstash Redis (REST). Kompyuterda: .data/db.json fayli.
import fs from "node:fs";
import path from "node:path";
import seed from "./seed.js";
import { HttpError } from "./http.js";
import { isHosted } from "./env.js";

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(...command) {
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(`Redis: ${data.error || r.status}`);
  return data.result;
}

const file = () => process.env.DATA_FILE || path.join(process.cwd(), ".data", "db.json");

function local(command, key, a, b) {
  let db = {};
  if (fs.existsSync(file())) db = JSON.parse(fs.readFileSync(file(), "utf8"));
  const hash = () => (db[key] ||= {});
  let out = null;
  if (command === "HGET") return db[key]?.[a] ?? null;
  if (command === "HVALS") return Object.values(db[key] || {});
  if (command === "HSET") hash()[a] = b;
  if (command === "HDEL") delete hash()[a];
  if (command === "HSETNX") {
    if (a in hash()) return 0;
    hash()[a] = b;
    out = 1;
  }
  if (command === "SETNX") {
    if (key in db) return 0;
    db[key] = a;
    out = 1;
  }
  if (command === "DEL") delete db[key];
  if (command === "INCR") {
    const now = Date.now();
    if (!db[key] || db[key].until < now) db[key] = { n: 0, until: now + 900_000 };
    out = ++db[key].n;
  }
  if (command === "EXPIRE") db[key].until = Date.now() + a * 1000;
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(db));
  return out;
}

export async function db(...command) {
  if (url && token) return redis(...command);
  if (isHosted()) throw new HttpError(500, "Database is not connected. Set the Upstash Redis variables.");
  return local(...command);
}

export async function ensureSeed() {
  if (!(await db("SETNX", "blogify:seeded", "1"))) return;
  try {
    for (const post of seed) await db("HSET", "blogify:posts", post.id, JSON.stringify(post));
  } catch (e) {
    await db("DEL", "blogify:seeded");
    throw e;
  }
}
