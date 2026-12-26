import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blogify-"));
process.env.DATA_FILE = path.join(dir, "db.json");
let server, base;

before(async () => {
  server = await createServer({ server: { port: 5199 }, logLevel: "silent" });
  await server.listen();
  base = `http://localhost:${server.config.server.port}/api/`;
});
after(async () => {
  await server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function call(method, url, body, token) {
  const res = await fetch(base + url, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), "Content-Type": "application/json" },
    body: body && (typeof body === "string" ? body : JSON.stringify(body)),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

const post = { title: "Test", content: "Hello\n\n## Part\nText", category: "Design", status: "Draft" };
const signup = (email) => call("POST", "auth?action=signup", { name: "Ali", email, password: "secret123" });

test("auth, CRUD and permissions", async () => {
  assert.equal((await call("GET", "posts")).data.length, 6);
  assert.equal((await call("POST", "posts", post)).status, 401);
  assert.equal((await call("GET", "posts?mine=1", null, "fake.token")).status, 401);

  const ali = (await signup("ali@example.com")).data.token;
  const vali = (await signup("vali@example.com")).data.token;
  assert.equal((await signup("ALI@example.com")).status, 409);
  assert.equal((await call("POST", "auth?action=login", { login: "ali@example.com", password: "wrong" })).status, 401);
  assert.equal((await call("POST", "auth?action=login", { login: "ali@example.com", password: "secret123" })).status, 200);
  const admin = (await call("POST", "auth?action=login", { login: "admin", password: "admin123" })).data.token;

  const created = await call("POST", "posts", post, ali); // POST
  assert.equal(created.status, 201);
  const url = `posts/${created.data.id}`;
  assert.equal((await call("GET", url)).status, 404); // draft hidden
  assert.equal((await call("GET", url, null, vali)).status, 404);
  assert.equal((await call("GET", url, null, ali)).status, 200); // GET
  assert.equal((await call("PUT", url, post, vali)).status, 403);
  assert.equal((await call("DELETE", url, null, vali)).status, 403);

  const png = "data:image/png;base64,iVBORw0KGgo=";
  const updated = await call("PUT", url, { ...post, title: "New", status: "Published", image: png }, ali); // PUT
  assert.equal(updated.data.title, "New");
  assert.equal((await call("GET", url)).status, 200);
  assert.equal((await fetch(`${base}posts?image=${created.data.id}`)).headers.get("content-type"), "image/png");
  assert.equal((await call("PUT", url, { ...post, image: "data:text/html;base64,PGI+" }, ali)).status, 400);
  assert.equal((await call("PUT", url, { ...post, title: " " }, ali)).status, 400);
  assert.equal((await call("POST", "posts", "{bad", ali)).status, 400);

  assert.equal((await call("DELETE", url, null, admin)).status, 200); // DELETE
  assert.equal((await call("GET", url, null, admin)).status, 404);
  for (const p of (await call("GET", "posts")).data) await call("DELETE", `posts/${p.id}`, null, admin);
  assert.equal((await call("GET", "posts")).data.length, 0); // seed does not come back
});

test("login attempts are limited", async () => {
  let status;
  for (let i = 0; i < 12; i++) status = (await call("POST", "auth?action=login", { login: "admin", password: "x" })).status;
  assert.equal(status, 429);
});
