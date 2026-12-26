// GET /api/posts          GET /api/posts/:id     GET /api/posts?mine=1
// POST /api/posts         PUT /api/posts/:id     DELETE /api/posts/:id
import { randomUUID } from "node:crypto";
import { db, ensureSeed } from "./_lib/db.js";
import { getUser, requireUser } from "./_lib/auth.js";
import { handle, HttpError, readBody, send, text } from "./_lib/http.js";

const POSTS = "blogify:posts";
const IMAGES = "blogify:images";
const CATEGORIES = ["Technology", "Productivity", "Design"];
const IMAGE = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/]+=*)$/;
const MAX_IMAGE = 400_000;
const MAX_PER_USER = 30;

const canEdit = (user, post) => !!user && (user.role === "admin" || user.id === post.ownerId);
const summary = ({ content, ...post }) => post;
const allPosts = async () => (await db("HVALS", POSTS)).map((s) => JSON.parse(s));

function validate(body) {
  const title = text(body.title, 150);
  const content = text(body.content, 20_000);
  if (!title || !content) throw new HttpError(400, "Enter a title and content.");
  if (!CATEGORIES.includes(body.category)) throw new HttpError(400, "Select a category.");
  if (!["Published", "Draft"].includes(body.status)) throw new HttpError(400, "Select a status.");
  if (body.image != null && !(typeof body.image === "string" && body.image.length <= MAX_IMAGE && IMAGE.test(body.image)))
    throw new HttpError(400, "Use a PNG, JPG or WebP image under 300 KB.");
  return { title, content, category: body.category, status: body.status };
}

const excerptOf = (content) => content.replace(/^## /gm, "").replace(/\s+/g, " ").slice(0, 140);

export default handle(async (req, res) => {
  await ensureSeed();
  const { id, image, mine } = req.query;

  // Rasm ro'yxatdan alohida beriladi, shunda ro'yxat yengil qoladi
  if (req.method === "GET" && image) {
    const match = IMAGE.exec((await db("HGET", IMAGES, String(image))) || "");
    if (!match) throw new HttpError(404, "Image not found.");
    res.statusCode = 200;
    res.setHeader("Content-Type", match[1]);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.end(Buffer.from(match[2], "base64"));
  }

  const find = async () => {
    const post = id && JSON.parse((await db("HGET", POSTS, String(id))) || "null");
    if (!post) throw new HttpError(404, "Post not found.");
    return post;
  };

  if (req.method === "GET") {
    if (id) {
      const post = await find();
      if (post.status !== "Published" && !canEdit(getUser(req), post)) throw new HttpError(404, "Post not found.");
      return send(res, 200, post);
    }
    const user = mine ? requireUser(req) : null;
    const list = (await allPosts())
      .filter((p) => (mine ? canEdit(user, p) : p.status === "Published"))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return send(res, 200, list.map(summary));
  }

  if (!["POST", "PUT", "DELETE"].includes(req.method)) throw new HttpError(405, "Method not allowed.");
  const user = requireUser(req);

  if (req.method === "POST") {
    const body = await readBody(req);
    const data = validate(body);
    if (user.role !== "admin" && (await allPosts()).filter((p) => p.ownerId === user.id).length >= MAX_PER_USER)
      throw new HttpError(403, `You can have up to ${MAX_PER_USER} posts.`);
    const now = new Date().toISOString();
    const post = {
      ...data,
      id: randomUUID(),
      excerpt: excerptOf(data.content),
      author: user.name,
      ownerId: user.id,
      hasImage: !!body.image,
      createdAt: now,
      updatedAt: now,
    };
    if (body.image) await db("HSET", IMAGES, post.id, body.image);
    await db("HSET", POSTS, post.id, JSON.stringify(post));
    return send(res, 201, post);
  }

  const old = await find();
  if (!canEdit(user, old)) throw new HttpError(403, "You can only change your own posts.");

  if (req.method === "DELETE") {
    await db("HDEL", POSTS, old.id);
    await db("HDEL", IMAGES, old.id);
    return send(res, 200, { ok: true });
  }

  const body = await readBody(req);
  const data = validate(body);
  const post = {
    ...old,
    ...data,
    excerpt: data.content === old.content ? old.excerpt : excerptOf(data.content),
    hasImage: body.image ? true : old.hasImage,
    updatedAt: new Date().toISOString(),
  };
  if (body.image) await db("HSET", IMAGES, post.id, body.image);
  await db("HSET", POSTS, post.id, JSON.stringify(post));
  send(res, 200, post);
});
