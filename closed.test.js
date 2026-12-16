import assert from "node:assert/strict";
import test from "node:test";
import { once } from "node:events";
test("Missing login configuration blocks access even with provider credentials", async (t) => {
  delete process.env.MUSE_PASSWORD;
  Object.assign(process.env, {
    MUSE_PROVIDER: "cloudflare",
    CLOUDFLARE_ACCOUNT_ID: "test",
    CLOUDFLARE_API_TOKEN: "fake",
  });
  delete process.env.VERCEL;
  process.env.PORT = "0";
  const { server } = await import("./server.js");
  t.after(() => server.close());
  if (!server.listening) await once(server, "listening");
  assert.equal(
    (await fetch("http://127.0.0.1:" + server.address().port + "/api/config"))
      .status,
    503,
  );
});
