import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.js";
import { isHosted } from "./env.js";

// Hostingda maxfiy qiymatlar faqat Environment Variables'dan olinadi
function env(name, devValue, min) {
  const value = process.env[name];
  if (isHosted()) {
    if (!value || value.length < min) throw new HttpError(500, `Set ${name} (at least ${min} characters) in the hosting settings.`);
    return value;
  }
  return value || devValue;
}

export const adminPassword = () => env("ADMIN_PASSWORD", "admin123", 8);
const secret = () => env("AUTH_SECRET", "local-development-secret", 32);

export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export const checkPassword = (password, stored) => safeEqual(hashPassword(password, stored.split(":")[0]), stored);

const sign = (data) => createHmac("sha256", secret()).update(data).digest("base64url");

export function createToken(user) {
  const data = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + 24 * 3600_000 })).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function getUser(req) {
  const [data, signature] = (req.headers.authorization || "").replace(/^Bearer /, "").split(".");
  if (!data || !signature || !safeEqual(sign(data), signature)) return null;
  const { exp, ...user } = JSON.parse(Buffer.from(data, "base64url").toString());
  return exp > Date.now() ? user : null;
}

export function requireUser(req) {
  const user = getUser(req);
  if (!user) throw new HttpError(401, "Please log in again.");
  return user;
}
