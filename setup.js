import { randomBytes } from "node:crypto";
import { readFileSync, appendFileSync } from "node:fs";
import { parseEnv } from "node:util";
let config = "";
try {
  config = readFileSync(".env", "utf8");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
const existing = parseEnv(config);
const defaults = {
  MUSE_USER: "reviewer",
  MUSE_PASSWORD: randomBytes(24).toString("hex"),
  MUSE_PROVIDER: "cloudflare",
  CLOUDFLARE_ACCOUNT_ID: "",
  CLOUDFLARE_API_TOKEN: "",
};
const additions = Object.entries(defaults).filter(
  ([k, v]) => !(k in existing) || (v && !existing[k]?.trim()),
);
if (additions.length)
  appendFileSync(
    ".env",
    "\n" + additions.map(([k, v]) => k + "=" + v).join("\n") + "\n",
    { mode: 0o600 },
  );
console.log(
  "Open .env privately to view your login and configure the provider. Never commit or share this file.",
);
