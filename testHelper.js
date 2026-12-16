import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
export function configure() {
  process.env.MUSE_USER = "test";
  process.env.MUSE_PASSWORD = randomBytes(24).toString("hex");
  delete process.env.VERCEL;
}
export async function login(http, base) {
  const response = await http(base + "/api/login", {
    method: "POST",
    headers: { "X-Muse": "1", "Content-Type": "application/json" },
    body: JSON.stringify({ user: "test", password: process.env.MUSE_PASSWORD }),
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly.*SameSite=Strict/);
  return cookie.split(";")[0];
}
