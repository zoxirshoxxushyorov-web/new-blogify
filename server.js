// Render uchun: qurilgan saytni (dist) va /api backendni bitta serverda beradi
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import auth from "./api/auth.js";
import posts from "./api/posts.js";

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");
const handlers = { auth, posts };
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
};

const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  // Noto'g'ri manzil serverni to'xtatib qo'ymasligi kerak
  let url, pathname;
  try {
    url = new URL(`http://localhost${req.url}`);
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.statusCode = 400;
    return res.end("Bad request");
  }

  const match = pathname.match(/^\/api\/(posts|auth)(?:\/([\w-]+))?$/);
  if (match) {
    req.query = Object.fromEntries(url.searchParams);
    if (match[2]) req.query.id = match[2];
    const ip = req.headers["cf-connecting-ip"];
    if (ip) req.headers["x-forwarded-for"] = ip;
    return handlers[match[1]](req, res);
  }
  if (pathname.startsWith("/api/")) {
    res.statusCode = 404;
    return res.end("Not found");
  }

  // dist papkasidan tashqariga chiqib bo'lmaydi
  let file = path.join(dist, pathname);
  if (!file.startsWith(dist + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
    file = path.join(dist, "index.html");
  }
  res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
  createReadStream(file)
    .on("error", () => {
      res.statusCode = 500;
      res.end("Server error");
    })
    .pipe(res);
});

server.listen(process.env.PORT || 3000, "0.0.0.0", () => console.log("Blogify is running"));
