import { configure, login } from "./testHelper.js";
configure();
import test from "node:test";
import assert from "node:assert/strict";
test("fal SDK through local routes with intercepted provider transport", async (t) => {
  process.env.PORT = "0";
  process.env.MUSE_PROVIDER = "fal";
  process.env.FAL_KEY = "test:dummy";
  const http = globalThis.fetch;
  let state = "queued",
    body;
  globalThis.fetch = async (url, init) => {
    assert.match(
      String(url),
      /^https:\/\/fal.ai\/api\/agent-v2\/sdk\/responses/,
    );
    body = init.body ? JSON.parse(init.body) : null;
    const pending = state === "waiting_for_input",
      done = state === "finished";
    const output = pending
      ? [
          {
            id: "q",
            type: "fal.input_request",
            kind: "approval",
            status: "pending",
            prompt: "Approve?",
            accepted_answers: ["approve", "reject"],
          },
        ]
      : done
        ? [
            {
              id: "art",
              type: "fal.artifact",
              media_type: "image",
              files: [
                { url: "https://example.org/file.png", mime_type: "image/png" },
              ],
            },
            {
              id: "m",
              type: "message",
              content: [{ type: "output_text", text: "Done" }],
            },
          ]
        : [];
    return Response.json({
      id: "r",
      output,
      status: done ? "completed" : pending ? "in_progress" : "queued",
      fal: {
        conversation_id: "c",
        phase: state,
        sequence_number: 1,
        pending_input_ids: pending ? ["q"] : [],
        final_artifact_ids: done ? ["art"] : [],
      },
    });
  };
  const { server } = await import("./server.js");
  t.after(() => {
    server.close();
    globalThis.fetch = http;
  });
  if (!server.listening)
    await new Promise((resolve) => server.once("listening", resolve));
  const cookie = await login(http, "http://127.0.0.1:" + server.address().port);
  async function call(action, extra = {}) {
    const r = await http(
      "http://127.0.0.1:" + server.address().port + "/api/task",
      {
        method: "POST",
        headers: { cookie, "content-type": "application/json", "x-muse": "1" },
        body: JSON.stringify({
          action,
          id: "r",
          key: crypto.randomUUID(),
          ...extra,
        }),
      },
    );
    const json = await r.json();
    assert.equal(r.status, 200, json.error);
    return json;
  }
  assert.equal(
    (await call("create", { prompt: "Make an image" })).conversation,
    "c",
  );
  state = "waiting_for_input";
  assert.equal((await call("read")).pending[0].kind, "approval");
  state = "finished";
  const result = await call("answer", {
    input: {
      input_request_id: "q",
      answer: { kind: "approval", decision: "approve" },
    },
  });
  assert.equal(result.text, "Done");
  assert.equal(result.media[0].id, "art");
  await call("create", {
    conversation: "c",
    prompt: "Warm it up",
    ref: result.media[0],
  });
  assert.equal(body.input[0].content[1].artifact_id, "art");
  assert.equal(body.conversation, "c");
});
