import express from "express";
import multer from "multer";
import { createFalClient } from "@fal-ai/client";
import { protect, generationLimit } from "./auth.js";

const app = express();
import { mountImages } from "./cloudflare.js";
const cloud = process.env.MUSE_PROVIDER !== "fal";
const live = cloud
  ? Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID?.trim() &&
      process.env.CLOUDFLARE_API_TOKEN?.trim(),
    )
  : Boolean(process.env.FAL_KEY?.trim());
const client = createFalClient();
const api = client.agent.responses;
const upload = multer({ limits: { files: 1, fileSize: 3 * 1024 * 1024 } });
app.use((req, res, next) => {
  if (
    (!process.env.VERCEL &&
      !["localhost", "127.0.0.1"].includes(req.hostname)) ||
    (req.headers.origin &&
      req.headers.origin !==
        (process.env.VERCEL ? "https://" : "http://") + req.headers.host)
  )
    return res.sendStatus(403);
  res.set("X-Content-Type-Options", "nosniff");
  next();
});
app.use(express.static("public"));
app.get("/", (_, res) => res.redirect("/index.html"));
app.get("/icons.js", (_, res) =>
  res.sendFile("node_modules/lucide/dist/umd/lucide.min.js", {
    root: process.cwd(),
  }),
);
protect(app);
app.get("/api/config", (_, res) => res.json({ live, cloud }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!live)
    return res.status(503).json({
      error: cloud
        ? "Configure Workers AI in .env."
        : "Add FAL_KEY in .env and restart MUSE.",
    });
  if (req.get("X-Muse") !== "1") return res.sendStatus(403);
  next();
});
app.use(express.json({ limit: cloud ? "4250kb" : "64kb" }));
app.post("/api/task", (req, res, next) =>
  req.body?.action === "create" ? generationLimit(req, res, next) : next(),
);
if (cloud) mountImages(app, upload);
else {
  app.post("/api/upload", upload.single("file"), async (req, res) => {
    const f = req.file;
    if (
      !f ||
      !["image/jpeg", "image/png", "image/webp", "video/mp4"].includes(
        f.mimetype,
      )
    )
      return res
        .status(400)
        .json({ error: "Choose JPG, PNG, WebP or MP4 up to 3 MB." });
    const url = await client.storage.upload(
      new File([f.buffer], f.originalname, { type: f.mimetype }),
    );
    res.json({ url, type: f.mimetype });
  });
  function snapshot(r) {
    // SDK convenience getters are omitted by JSON.stringify.
    const media = (
      r.final_artifacts.length ? r.final_artifacts : r.artifacts
    ).flatMap((a) => {
      const f = a.files?.find(
        (f) =>
          f.mime_type.startsWith(a.media_type + "/") &&
          f.url.startsWith("https://"),
      );
      return f ? [{ id: a.id, url: f.url, type: f.mime_type }] : [];
    });
    return {
      id: r.id,
      conversation: r.fal.conversation_id,
      status: r.status,
      phase: r.fal.phase,
      text: r.output_text,
      media,
      pending: r.pending_inputs,
      retry: r.fal.pending_submission?.action,
      error:
        r.error?.message ||
        r.output.find(
          (o) => o.type === "fal.operation" && o.status === "failed",
        )?.error?.message,
    };
  }
  app.post("/api/task", async (req, res) => {
    const { action, id, key, prompt, conversation, ref, input } = req.body;
    const options = { timeoutMs: 30000, idempotencyKey: key };
    let r;
    if (action === "read") r = await api.retrieve(id, { timeoutMs: 25000 });
    else if (action === "cancel") r = await api.cancel(id, options);
    else if (action === "answer") r = await api.answer(id, input, options);
    else if (
      action === "create" &&
      typeof prompt === "string" &&
      prompt.trim() &&
      prompt.length <= 5000
    ) {
      const content = [{ type: "input_text", text: prompt }];
      if (ref?.id)
        content.push({ type: "fal.input_artifact", artifact_id: ref.id });
      else if (ref?.url) {
        if (!/^https:\/\//i.test(ref.url))
          return res.status(400).json({ error: "Use an HTTPS media link." });
        content.push(
          ref.type.startsWith("video/")
            ? { type: "input_file", file_url: ref.url, mime_type: ref.type }
            : { type: "input_image", image_url: ref.url },
        );
      }
      r = await api.create(
        {
          conversation,
          input: [{ role: "user", content }],
          fal: { on_ambiguity: "ask" },
        },
        options,
      );
    } else
      return res.status(400).json({ error: "Enter a shorter description." });
    res.json(snapshot(r));
  });
}
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.status === 413)
    return res.status(413).json({ error: "Use one file up to 3 MB." });
  if (err.status === 400)
    return res.status(400).json({ error: "Invalid request." });
  res
    .status(502)
    .json({
      error:
        {
          401: "Check provider credentials.",
          403: "Check provider permissions.",
          402: "Check provider credits.",
          429: "Rate limit reached. Retry later.",
        }[err.status] || "Request failed. Try again later.",
    });
});
export default app;
export const server = process.env.VERCEL
  ? null
  : app.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
      console.log(
        "MUSE http://127.0.0.1:" + (process.env.PORT || 3000),
        live ? (cloud ? "Cloudflare Workers AI" : "fal") : "local preview",
      ),
    );
