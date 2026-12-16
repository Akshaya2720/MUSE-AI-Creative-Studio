import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import express from "express";

const user = process.env.MUSE_USER?.trim();
const password = process.env.MUSE_PASSWORD;
const lifetime = 8 * 60 * 60;
const cookie = {
  httpOnly: true,
  secure: !!process.env.VERCEL,
  sameSite: "strict",
  path: "/",
};
const sign = (value) =>
  createHmac("sha256", password).update(value).digest("hex");
function equal(a, b) {
  return timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
}

// Bound memory on warm functions. Instances do not share counters.
function throttle(max, windowMs) {
  const buckets = new Map();
  return (req, res, next) => {
    const ip = process.env.VERCEL
      ? req.get("x-vercel-forwarded-for") || req.ip
      : req.ip;
    const now = Date.now();
    let entry = buckets.get(ip);
    if (!entry || entry.until <= now) {
      if (buckets.size >= 1000) buckets.delete(buckets.keys().next().value);
      entry = { until: now + windowMs, n: 0 };
      buckets.set(ip, entry);
    }
    if (++entry.n > max)
      return res
        .status(429)
        .json({ error: "Too many attempts. Please wait and retry." });
    next();
  };
}

export function protect(app) {
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && req.get("X-Muse") !== "1")
      return res.sendStatus(403);
    if (!user || !password || password.length < 16)
      return res
        .status(503)
        .json({
          error:
            "Studio login is not configured. Set MUSE_USER and a MUSE_PASSWORD of at least 16 characters.",
        });
    next();
  });
  app.post(
    "/api/login",
    throttle(10, 60000),
    express.json({ limit: "2kb" }),
    (req, res) => {
      const input = req.body;
      if (
        typeof input?.user !== "string" ||
        typeof input.password !== "string" ||
        !equal(
          JSON.stringify([input.user.trim(), input.password]),
          JSON.stringify([user, password]),
        )
      )
        return res
          .status(401)
          .json({ error: "Incorrect login ID or password." });
      const payload =
        Date.now() + lifetime * 1000 + "." + randomBytes(16).toString("hex");
      res
        .cookie("muse", payload + "." + sign(user + "|" + payload), {
          ...cookie,
          maxAge: lifetime * 1000,
        })
        .json({ ok: true });
    },
  );
  app.post("/api/logout", (_, res) =>
    res.clearCookie("muse", cookie).json({ ok: true }),
  );
  app.use("/api", (req, res, next) => {
    const token = req.headers.cookie?.match(
      /(?:^|;\s*)muse=(\d+\.\w+)\.([a-f0-9]{64})(?:;|$)/,
    );
    if (
      !token ||
      Number(token[1].split(".")[0]) <= Date.now() ||
      !equal(token[2], sign(user + "|" + token[1]))
    )
      return res.status(401).json({ error: "Sign in to continue." });
    next();
  });
}
export const generationLimit = throttle(6, 60000);
