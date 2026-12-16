import { randomUUID } from "node:crypto";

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
function mediaFile(bytes) {
  if (bytes.length > 3 * 1024 * 1024)
    throw Error("Image exceeds 3 MB. Try a smaller image.");
  const type = "image/" + format(bytes);
  return {
    id: randomUUID(),
    type,
    url: "data:" + type + ";base64," + bytes.toString("base64"),
  };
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
      typeof ref.url !== "string" ||
      !/^data:image\/(jpeg|png|webp);base64,/.test(ref.url)
    )
      throw Error("Attach a JPG, PNG or WebP from this studio.");
    const bytes = Buffer.from(ref.url.split(",")[1], "base64");
    if (bytes.length > 3145728) throw Error("Reference exceeds 3 MB.");
    const ext = format(bytes);
    form.set(
      "input_image_0",
      new Blob([bytes], { type: "image/" + ext }),
      "reference." + ext,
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
        (hint || "Request unsuccessful."),
    );
  }
  const image = data?.result?.image ?? data?.image;
  if (typeof image !== "string") throw Error("Cloudflare returned no image.");
  const media = mediaFile(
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
  app.post("/api/upload", upload.single("file"), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "Select an image." });
    try {
      res.json(mediaFile(req.file.buffer));
    } catch {
      res.status(400).json({ error: "Choose a JPG, PNG or WebP." });
    }
  });
  // Share repeated submissions with the same key instead of spending quota twice.
  const tasks = new Map();
  app.post("/api/task", async (req, res) => {
    const { action, key } = req.body || {};
    if (
      action !== "create" ||
      typeof key !== "string" ||
      !key ||
      key.length > 100
    )
      return res.status(400).json({ error: "Invalid request." });
    if (!tasks.has(key)) {
      if (tasks.size >= 12) tasks.delete(tasks.keys().next().value);
      tasks.set(key, generate(req.body));
      setTimeout(() => tasks.delete(key), 90000).unref();
    }
    try {
      res.json(await tasks.get(key));
    } catch (e) {
      tasks.delete(key);
      res.status(502).json({
        error: String(e.message)
          .replaceAll(process.env.CLOUDFLARE_API_TOKEN, "[hidden]")
          .slice(0, 250),
      });
    }
  });
}
