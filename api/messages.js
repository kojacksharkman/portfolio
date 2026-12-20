import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export default async function messages(req, res) {
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    SUPABASE_SECRET_KEY: secret,
    TURNSTILE_SITE_KEY: sitekey,
    TURNSTILE_SECRET_KEY: captcha,
    PORTFOLIO_HOST: host,
  } = process.env;
  const reply = (code, body = {}) => res.status(code).json(body);
  res.setHeader("Cache-Control", "private, no-store");
  if (
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !key?.startsWith("sb_publishable_")
  )
    return reply(503);
  const ready = Boolean(secret && sitekey && captcha && host);
  if (req.method === "GET")
    return reply(200, { url, key, sitekey: ready ? sitekey : null });
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return reply(405);
  }
  if (!ready) return reply(503);
  if (req.headers.origin !== "https://" + host) return reply(403);
  if (!/^application\/json\b/i.test(req.headers["content-type"] ?? ""))
    return reply(415);
  if (Number(req.headers["content-length"]) > 24576) return reply(413);
  const data = req.body;
  if (
    !data ||
    data.website ||
    !["name", "email", "message", "token"].every(
      (k) => typeof data[k] === "string" && data[k].trim(),
    )
  )
    return reply(400);
  const { token } = data;
  const name = data.name.trim(),
    email = data.email.trim(),
    message = data.message.trim();
  if (
    name.length > 100 ||
    /[\r\n]/.test(name) ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    message.length > 3000 ||
    token.length > 2048 ||
    (name + email + message).includes("\0")
  )
    return reply(400);
  const ip = req.headers["x-vercel-forwarded-for"]?.split(",")[0].trim();
  if (!isIP(ip)) return reply(503);
  try {
    const check = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: new URLSearchParams({
          secret: captcha,
          response: token,
          remoteip: ip,
        }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!check.ok) return reply(503);
    const verified = await check.json();
    if (
      verified.success !== true ||
      verified.hostname !== host ||
      verified.action !== "portfolio_contact"
    )
      return reply(403);
    const result = await fetch(url + "/rest/v1/rpc/submit_portfolio_message", {
      method: "POST",
      headers: { apikey: secret, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_name: name,
        p_email: email,
        p_message: message,
        p_fingerprint: createHmac("sha256", secret).update(ip).digest("hex"),
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!result.ok) return reply(503);
    const saved = await result.json();
    return saved === true
      ? reply(201, { saved: true })
      : reply(saved === false ? 429 : 503);
  } catch {
    return reply(503);
  }
}
