import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

test("production server", { skip: !existsSync("dist") && "run npm run build first" }, async () => {
  const env = { ...process.env, PORT: "5311", RENDER: "true" };
  for (const key of ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL", "ADMIN_PASSWORD", "AUTH_SECRET"]) delete env[key];
  const child = spawn("node", ["server.js"], { env });
  try {
    await new Promise((resolve) => child.stdout.once("data", resolve));
    const get = (url) => fetch(`http://localhost:5311${url}`);
    for (const url of ["/", "/dashboard", "/../server.js", "/%2e%2e%2fpackage.json"]) {
      assert.match(await (await get(url)).text(), /<div id="root">/);
    }
    assert.equal((await get("/%")).status, 400);
    // Sozlanmagan hostingda standart parol ham, lokal baza ham ishlatilmaydi
    assert.equal((await get("/api/posts")).status, 500);
    const login = await fetch("http://localhost:5311/api/auth?action=login", { method: "POST", body: "{}" });
    assert.equal(login.status, 500);
  } finally {
    child.kill();
  }
});
