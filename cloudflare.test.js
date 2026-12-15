import test from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
test("Cloudflare image request, reference edit, repeat protection and quota error", async (t) => {
  Object.assign(process.env, {
    PORT: "0",
    MUSE_PROVIDER: "cloudflare",
    CLOUDFLARE_ACCOUNT_ID: "sample",
    CLOUDFLARE_API_TOKEN: "dummy",
    FAL_KEY: "must-not-use",
  });
  const real = globalThis.fetch,
    files = [],
    calls = [];
  globalThis.fetch = async (url, opts) => {
    assert.ok(
      url.startsWith(
        "https://api.cloudflare.com/client/v4/accounts/sample/ai/run/",
      ),
    );
    assert.equal(opts.headers.Authorization, "Bearer dummy");
    calls.push(opts.body);
    if (calls.length === 3)
      return Response.json({ success: false }, { status: 429 });
    return Response.json({
      success: true,
      result: {
        image:
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      },
    });
  };
  const { server } = await import("./server.js");
  t.after(async () => {
    globalThis.fetch = real;
    server.close();
    for (const f of files) await rm("muse-images/" + f, { force: true });
  });
  if (!server.listening) await new Promise((r) => server.once("listening", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const call = async (key, ref) =>
    (
      await real(base + "/api/task", {
        method: "POST",
        headers: { "X-Muse": "1", "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          prompt: "lavender",
          key,
          ratio: "4:5",
          ref,
        }),
      })
    ).json();
  const first = (await call("one")).media[0];
  files.push(first.id);
  assert.equal((await real(base + first.url)).status, 200);
  assert.equal((await call("one")).media[0].id, first.id);
  const edit = (await call("two", first)).media[0];
  files.push(edit.id);
  assert.equal(calls[1].get("width"), "640");
  assert.equal(calls[1].get("input_image_0").type, "image/png");
  assert.match((await call("three")).error, /quota/);
});
