import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import express from "express";

const folder = "muse-images";
const formats = {
  "1:1": [768, 768],
  "4:5": [640, 800],
  "9:16": [576, 1024],
  "16:9": [1024, 576],
};
function format(bytes) {
  const s = bytes.subarray(0, 12).toString("hex");
  if (s.startsWith("ffd8ff")) return "jpeg";
  if (s.startsWith("89504e470d0a1a0a")) return "png";
  if (s.startsWith("52494646") && s.endsWith("57454250")) return "webp";
  throw Error("Expected a JPG, PNG or WebP image.");
}
async function save(bytes) {
  const ext = format(bytes),
    id = randomUUID() + "." + ext;
  await mkdir(folder, { recursive: true });
  await writeFile(folder + "/" + id, bytes);
  return { id, type: "image/" + ext, url: "/images/" + id };
}
async function generate({ prompt, ref, ratio }) {
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 5000)
    throw Error("Enter an image description.");
  const form = new FormData();
  const [width, height] = Object.hasOwn(formats, ratio)
    ? formats[ratio]
    : formats["1:1"];
  form.set("prompt", prompt);
  form.set("width", String(width));
  form.set("height", String(height));
  if (ref) {
    if (
      typeof ref.id !== "string" ||
      !/^([a-f0-9-]{36})\.(jpeg|webp|png)$/.test(ref.id)
    )
      throw Error("Attach an image from this studio.");
    const bytes = await readFile(folder + "/" + ref.id).catch(() => {
      throw Error("Reference missing. Upload it again.");
    });
    form.set(
      "input_image_0",
      new Blob([bytes], { type: "image/" + format(bytes) }),
      ref.id,
    );
  }
  const url =
    "https://api.cloudflare.com/client/v4/accounts/" +
    encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID.trim()) +
    "/ai/run/@cf/black-forest-labs/flux-2-klein-4b";
  const response = await fetch(url, {
    method: "POST",
    body: form,
    headers: {
      Authorization: "Bearer " + process.env.CLOUDFLARE_API_TOKEN.trim(),
    },
    signal: AbortSignal.timeout(120000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.success === false) {
    const hint = {
      401: "Check the Workers AI token.",
      403: "Check token permissions and account ID.",
      429: "Rate or quota limit reached. Wait before trying again.",
      402: "Free usage unavailable. Check your Workers plan.",
    }[response.status];
    throw Error(
      "Cloudflare " +
        response.status +
        " · " +
        (hint || data?.errors?.[0]?.message || "Request unsuccessful."),
    );
  }
  const image = data?.result?.image ?? data?.image;
  if (typeof image !== "string") throw Error("Cloudflare returned no image.");
  const media = await save(
    Buffer.from(image.replace(/^data:image\/[^;]+;base64,/, ""), "base64"),
  );
  return {
    status: "completed",
    phase: "finished",
    text: ref ? "Image edited · FLUX.2" : "Image created · FLUX.2",
    media: [media],
  };
}
export function mountImages(app, upload) {
  app.use("/images", express.static(folder, { index: false }));
  app.post("/api/upload", upload.single("file"), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Select an image." });
    res.json(await save(req.file.buffer));
  });
  // Share repeated submissions with the same key instead of spending quota twice.
  const tasks = new Map();
  app.post("/api/task", async (req, res) => {
    const { action, key } = req.body || {};
    if (action !== "create" || typeof key !== "string" || !key)
      return res.status(400).json({ error: "Invalid request." });
    if (!tasks.has(key)) {
      tasks.set(key, generate(req.body));
      setTimeout(() => tasks.delete(key), 600000).unref();
    }
    try {
      res.json(await tasks.get(key));
    } catch (e) {
      tasks.delete(key);
      res
        .status(502)
        .json({
          error: String(e.message)
            .replaceAll(process.env.CLOUDFLARE_API_TOKEN, "[hidden]")
            .slice(0, 250),
        });
    }
  });
}
