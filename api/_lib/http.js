export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

const LIMIT = 600_000;

export async function readBody(req) {
  let body;
  try {
    body = req.body;
    if (body === undefined) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > LIMIT) throw new HttpError(413, "Request is too large.");
      }
      body = raw ? JSON.parse(raw) : {};
    }
  } catch (e) {
    throw e instanceof HttpError ? e : new HttpError(400, "Invalid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Invalid request body.");
  return body;
}

export const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(e);
    send(res, e.status || 500, { error: e instanceof HttpError ? e.message : "Server error. Try again." });
  }
};
