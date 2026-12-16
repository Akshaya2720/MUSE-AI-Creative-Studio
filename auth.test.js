import test from "node:test";
import assert from "node:assert/strict";
import { configure, login } from "./testHelper.js";
import { once } from "node:events";
test("Reviewer access, file checks, logout and request throttling", async (t) => {
  configure();
  Object.assign(process.env, {
    PORT: "0",
    MUSE_PROVIDER: "cloudflare",
    CLOUDFLARE_ACCOUNT_ID: "test",
    CLOUDFLARE_API_TOKEN: "fake",
  });
  const { server } = await import("./server.js");
  t.after(() => server.close());
  if (!server.listening) await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (path, cookie = "", data = {}, headers = {}) =>
    fetch(base + "/api/" + path, {
      method: "POST",
      headers: {
        cookie,
        "X-Muse": "1",
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(data),
    });
  assert.equal((await fetch(base + "/api/config")).status, 401);
  for (const path of ["upload", "task", "login"])
    assert.equal((await post(path)).status, 401);
  assert.equal(
    (await post("login", "", {}, { Origin: "https://example.org" })).status,
    403,
  );
  const cookie = await login(fetch, base);
  assert.equal((await post("task", cookie + "x")).status, 401);
  assert.equal((await post("task", cookie, {}, { "X-Muse": "0" })).status, 403);
  const sendFile = (bytes) => {
    const body = new FormData();
    body.set("file", new Blob([bytes], { type: "image/png" }), "image.png");
    return fetch(base + "/api/upload", {
      method: "POST",
      headers: { cookie, "X-Muse": "1" },
      body,
    });
  };
  assert.equal((await sendFile("bad")).status, 400);
  assert.equal((await sendFile(Buffer.alloc(3145729))).status, 413);
  assert.equal(
    (await sendFile(Buffer.from("89504e470d0a1a0a", "hex"))).status,
    200,
  );
  for (let i = 0; i < 6; i++)
    assert.equal(
      (await post("task", cookie, { action: "create" })).status,
      400,
    );
  assert.equal((await post("task", cookie, { action: "create" })).status, 429);
  assert.match(
    (await post("logout", cookie)).headers.get("set-cookie"),
    /Expires=.*1970/,
  );
});
