// POST /api/auth?action=signup | login     GET /api/auth?action=me
import { randomUUID } from "node:crypto";
import { db } from "./_lib/db.js";
import { adminPassword, checkPassword, createToken, hashPassword, requireUser, safeEqual } from "./_lib/auth.js";
import { handle, HttpError, readBody, send, text } from "./_lib/http.js";

// Parol tanlashga urinishlarni cheklash
async function limit(req, action, max) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  const key = `blogify:rate:${action}:${ip}`;
  const count = await db("INCR", key);
  if (count === 1) await db("EXPIRE", key, 900);
  if (count > max) throw new HttpError(429, "Too many attempts. Try again in 15 minutes.");
  return key;
}

const session = (user) => ({ token: createToken(user), user });

export default handle(async (req, res) => {
  const { action } = req.query;

  if (action === "me" && req.method === "GET") return send(res, 200, { user: requireUser(req) });
  if (req.method !== "POST" || !["login", "signup"].includes(action)) throw new HttpError(405, "Method not allowed.");

  const key = await limit(req, action, action === "login" ? 10 : 5);
  const body = await readBody(req);
  const password = typeof body.password === "string" ? body.password : "";

  if (action === "signup") {
    const name = text(body.name, 60);
    const email = text(body.email, 120).toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Enter your name and a valid email.");
    if (password.length < 6 || password.length > 100) throw new HttpError(400, "Password must be 6 to 100 characters.");
    const user = { id: randomUUID(), name, role: "user" };
    const created = await db("HSETNX", "blogify:users", email, JSON.stringify({ ...user, password: hashPassword(password) }));
    if (!created) throw new HttpError(409, "This email is already registered.");
    return send(res, 201, session(user));
  }

  const login = text(body.login, 120).toLowerCase();
  let user = null;
  if (["admin", "loginadmin"].includes(login)) {
    if (safeEqual(password, adminPassword())) user = { id: "admin", name: "Admin", role: "admin" };
  } else {
    const saved = JSON.parse((await db("HGET", "blogify:users", login)) || "null");
    if (saved && password.length <= 100 && checkPassword(password, saved.password)) {
      user = { id: saved.id, name: saved.name, role: saved.role };
    }
  }
  if (!user) throw new HttpError(401, "Wrong login or password.");
  await db("DEL", key);
  send(res, 200, session(user));
});
