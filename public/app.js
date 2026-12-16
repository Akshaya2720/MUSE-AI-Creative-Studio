import { art } from "./art.js";
const $ = (s) => document.querySelector(s),
  icons = () => lucide.createIcons();
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function button(text, fn, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
const uid = () => crypto.randomUUID(),
  box = $("textarea"),
  dialog = $("dialog"),
  article = $("article"),
  thread = $("#thread");
let timer;
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  timer = setTimeout(() => ($("#toast").hidden = true), 4400);
}
function modal(title, ...nodes) {
  article.replaceChildren(el("h2", title), ...nodes);
  dialog.showModal();
}
$("#close").onclick = () => dialog.close();
$("#toggle").onclick = $("#closeNav").onclick = () =>
  document.body.classList.toggle("hide");
import { config } from "./login.js";
import { historyStore } from "./history.js";
const { live, cloud } = config;
$("#mode").textContent = live
  ? cloud
    ? "Workers AI"
    : "fal Agent"
  : "Local preview";
$("#mode").classList.toggle("live", live);
$("#help").onclick = $("#mode").onclick = () =>
  modal(
    "Studio guide",
    el(
      "p",
      live
        ? cloud
          ? "Prompts and selected images go to Cloudflare. Use Workers Free to avoid paid overages."
          : "Requests use your fal account and can incur charges. Choose one example, edit the prompt and send."
        : "Local preview uses three built-in illustrations. Try a landscape, perfume or citrus prompt, then edit the palette. No AI requests run here.",
    ),
    el(
      "p",
      live
        ? "Attach a reference or select Edit under an image. Use Compare to review the change."
        : "For free image generation, configure Cloudflare Workers AI in .env and restart. See README.md.",
    ),
    el(
      "p",
      "History stays in this browser after sign-out. Clear it before leaving a shared computer. This does not delete provider data.",
    ),
    button("Clear local history", async () => {
      if (
        confirm(
          "Remove this mode’s local history? Running tasks will continue on the server.",
        )
      ) {
        try {
          await historyStore(storage, []);
        } catch {
          return toast("Cannot clear history in this browser.");
        }
        location.reload();
      }
    }),
  );
if (!live) {
  $("#add").hidden = true;
  $("#subtitle").textContent =
    "Explore three sample illustrations and remix their colours offline.";
  $("#kind").parentElement.hidden = $("#ratio").parentElement.hidden = true;
  box.placeholder = "Try “a sunset landscape” or choose an example below…";
}
if (cloud && live) {
  $("#kind").parentElement.hidden = true;
  $("#subtitle").textContent =
    "Describe an image or attach a photo to edit with FLUX.2.";
}
const storage = "muse-v3-" + cloud + live;
let chats = [],
  current,
  reference,
  offset = 0;
try {
  chats = (await historyStore(storage)) || [];
} catch {
  toast("History is unavailable.");
}
async function save() {
  try {
    await historyStore(storage, chats);
  } catch {
    toast("Browser storage full. New changes may be lost.");
  }
}
function choose(c) {
  current = c;
  reference = null;
  box.value = "";
  document.body.classList.remove("hide");
  dialog.close();
  render(true);
}
$("#new").onclick = () => {
  choose();
  box.focus();
};
const examples = [
  [
    "Dreamy landscapes",
    "Create a vintage travel print of violet mountains, pine trees and a peach sunset reflected in a lake.",
  ],
  [
    "Product photography",
    "Create a luxury amber perfume bottle labelled SOLA on warm peach stone with soft palm shadows.",
  ],
  [
    "Botanical illustration",
    "Illustrate bright Sicilian lemons and deep green leaves in a textured retro screen print.",
  ],
];
function samples() {
  $("#samples").replaceChildren();
  for (let i = 0; i < 3; i++) {
    const k = (i + offset) % 3,
      [name, prompt] = examples[k];
    const b = button("", () => {
      box.value = prompt;
      $("#kind").value = "Image";
      box.focus();
    });
    const img = el("img"),
      span = el("span", name),
      arrow = el("i");
    arrow.dataset.lucide = "arrow-up-right";
    img.src = art(k, offset * 35);
    img.alt = "";
    span.append(arrow);
    b.append(img, span);
    $("#samples").append(b);
  }
  icons();
}
$("#shuffle").onclick = () => {
  offset = (offset + 1) % 3;
  samples();
};
samples();
function media(m) {
  const video = m.type.startsWith("video");
  const e = el(video ? "video" : "img");
  e.src = m.url;
  if (video) {
    e.controls = true;
    e.playsInline = true;
  } else e.alt = "Creative reference or result";
  e.onerror = () => {
    e.title = "Media unavailable. The link may have expired.";
  };
  return e;
}
function setRef(m) {
  reference = m;
  const node = $("#ref");
  node.replaceChildren();
  if (m)
    node.append(
      media(m),
      el("span", "Reference"),
      button("Remove", () => setRef(null)),
    );
  box.focus();
}
$("#gallery").onclick = () => {
  const grid = el("div", null, "grid");
  for (const c of chats)
    for (const t of [...c.turns].reverse())
      for (const m of t.media || []) {
        const b = button("", () => {
          choose(c);
          document.getElementById(t.local).scrollIntoView();
        });
        b.title = c.name;
        b.append(media(m));
        grid.append(b);
      }
  modal(
    "Creations",
    grid.childElementCount
      ? grid
      : el("p", "Your generated images and videos will appear here."),
  );
};
async function request(path, body) {
  const file = body instanceof FormData;
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      "X-Muse": "1",
      ...(file ? {} : { "Content-Type": "application/json" }),
    },
    body: file ? body : JSON.stringify(body),
  });
  if (r.status === 401) {
    location.reload();
    throw Error("Session expired.");
  }
  const data = await r
    .json()
    .catch(() => ({
      error: "Request interrupted. Check the file size and try again.",
    }));
  if (!r.ok) throw Error(data.error || "Request failed");
  return data;
}
$("#add").onclick = () => {
  if (!live) return $("#help").click();
  const file = el("input"),
    url = el("input"),
    error = el("p", null, "error");
  file.type = "file";
  url.hidden = cloud;
  file.accept = cloud
    ? "image/png,image/jpeg,image/webp"
    : "image/png,image/jpeg,image/webp,video/mp4";
  url.placeholder = "https://… direct image or MP4 URL";
  const attach = button(
    "Attach",
    async () => {
      attach.disabled = true;
      try {
        let m;
        if (file.files.length) {
          const f = file.files[0];
          if (f.size > 3145728) throw Error("3 MB maximum.");
          const form = new FormData();
          form.append("file", f);
          m = await request("upload", form);
        } else {
          if (cloud) throw Error("Choose an image file.");
          const link = new URL(url.value);
          if (link.protocol !== "https:") throw Error("Use an HTTPS URL.");
          m = {
            url: link.href,
            type: /\.mp4$/i.test(link.pathname) ? "video/mp4" : "image/*",
          };
        }
        if (dialog.open && article.contains(attach)) {
          dialog.close();
          setRef(m);
        }
      } catch (e) {
        error.textContent = e.message;
      } finally {
        attach.disabled = false;
      }
    },
    "primary",
  );
  modal(
    "Add a reference",
    el(
      "p",
      cloud
        ? "Choose a JPG, PNG or WebP up to 3 MB. Sending a prompt shares the image with Cloudflare."
        : "Upload a JPG, PNG, WebP or MP4 up to 3 MB to fal, or paste a public media link.",
    ),
    file,
    url,
    error,
    attach,
  );
};
function compare(a, b) {
  const panel = el("div", null, "compare"),
    left = media(a),
    right = media(b),
    slider = el("input");
  panel.append(left, right);
  slider.type = "range";
  slider.setAttribute("aria-label", "Reveal original");
  slider.oninput = () =>
    (right.style.clipPath = "inset(0 0 0 " + slider.value + "%)");
  modal("Before / After", panel, slider);
}
async function download(m) {
  try {
    const r = await fetch(m.url);
    if (!r.ok) throw Error();
    const link = el("a");
    link.href = URL.createObjectURL(await r.blob());
    link.download =
      "Muse-" + Date.now() + "." + m.type.split("/")[1].split("+")[0];
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  } catch {
    const a = el("a", "Open original file to save");
    a.href = m.url;
    a.target = "_blank";
    a.rel = "noopener";
    modal("Save original", a);
  }
}
function result(m, t) {
  const card = el("div", null, "result"),
    view = media(m),
    actions = el("div", null, "actions");
  if (view.tagName === "IMG")
    view.onclick = () => modal("Full image", media(m));
  actions.append(
    button("Edit", () => setRef(m)),
    button("Download", () => download(m)),
  );
  if (t.ref?.type.startsWith("image") && m.type.startsWith("image"))
    actions.append(button("Compare", () => compare(t.ref, m)));
  if (live && !cloud && m.type.startsWith("image"))
    actions.append(
      button("Animate", () => {
        setRef(m);
        $("#kind").value = "Video";
        box.value = "Animate this image with a gentle camera push-in.";
      }),
    );
  else if (!live)
    actions.append(
      button("Remix colours", () => {
        setRef(m);
        box.value = "Change the colour palette";
      }),
    );
  card.append(view, actions);
  return card;
}
function question(c, t, p) {
  const section = el("div");
  section.append(el("strong", p.prompt));
  function answer(value) {
    t.answer = {
      action: "answer",
      id: t.id,
      key: uid(),
      input: { input_request_id: p.id, answer: value },
    };
    run(c, t, t.answer);
  }
  if (p.kind === "approval") {
    for (const decision of p.accepted_answers)
      section.append(
        button(decision === "approve" ? "Approve" : "Reject", () =>
          answer({ kind: "approval", decision }),
        ),
      );
  } else {
    const readers = p.questions.map((q) => {
      const group = el("fieldset"),
        custom = el("input");
      group.append(el("legend", q.text));
      const choices = q.options.map((o) => {
        const control = el("input"),
          label = el("label");
        control.type = q.multiple ? "checkbox" : "radio";
        control.name = q.id;
        control.value = o.id;
        label.append(control, document.createTextNode(o.label));
        group.append(label);
        return control;
      });
      custom.placeholder = "Your answer";
      if (q.allow_text) group.append(custom);
      section.append(group);
      return () => ({
        question_id: q.id,
        selected_option_ids: choices
          .filter((x) => x.checked)
          .map((x) => x.value),
        text: custom.value.trim() || undefined,
      });
    });
    section.append(
      button(
        "Continue",
        () => {
          const answers = readers.map((f) => f());
          if (answers.some((a) => !a.text && !a.selected_option_ids.length))
            return toast("Answer each question first.");
          answer({ kind: "answers", answers });
        },
        "primary",
      ),
    );
  }
  return section;
}
const active = (t) =>
  t && (!t.status || ["queued", "in_progress"].includes(t.status));
function render(bottom = false) {
  const c = current,
    last = c?.turns.at(-1);
  const follow =
    bottom ||
    thread.scrollHeight - thread.scrollTop - thread.clientHeight < 100;
  $("nav").replaceChildren(
    ...chats.map((x) =>
      button(x.name, () => choose(x), x === c ? "active" : ""),
    ),
  );
  if (!chats.length) $("nav").append(el("small", "No chats yet"));
  $("#title").textContent = c?.name || "Creative studio";
  $("#home").hidden = !!c;
  thread.hidden = !c;
  const target = c ? $("#dock") : $("#slot");
  if (!target.contains($("#composer"))) target.append($("#composer"));
  $("#send").disabled = !!active(last);
  $("#ref").replaceChildren();
  if (reference)
    $("#ref").append(
      media(reference),
      el("span", "Reference"),
      button("Remove", () => setRef(null)),
    );
  thread.replaceChildren();
  if (!c) return;
  for (const t of c.turns) {
    const user = el("div", t.prompt, "user"),
      who = el("div", "Muse", "who");
    user.id = t.local;
    if (t.ref) user.prepend(media(t.ref));
    who.prepend(el("span", null, "mark"));
    thread.append(user, who, el("div", t.text, "reply"));
    for (const m of t.media || []) thread.append(result(m, t));
    if (t.error || t.issue) thread.append(el("p", t.issue || t.error, "error"));
    if (t.issue) {
      thread.append(button("Retry connection", () => run(c, t, t.request)));
      if (t.id)
        thread.append(
          button("Check current status", () =>
            run(c, t, { action: "read", id: t.id }),
          ),
        );
      else
        thread.append(
          button("Dismiss locally", () => {
            t.status = "cancelled";
            delete t.issue;
            save();
            render();
          }),
        );
    } else if (active(t)) {
      if (t.retry && t.answer)
        thread.append(button("Resume saved answer", () => run(c, t, t.answer)));
      else if (t.phase === "waiting_for_input")
        for (const p of t.pending) thread.append(question(c, t, p));
      else
        thread.append(
          el(
            "p",
            {
              queued: "Queued…",
              running: "Creating…",
              cancelling: "Stopping…",
            }[t.phase] || (cloud ? "Creating with FLUX.2…" : "Contacting fal…"),
            "progress",
          ),
        );
      if (t.id)
        thread.append(
          button("Stop", () =>
            run(c, t, { action: "cancel", id: t.id, key: uid() }),
          ),
        );
    } else if (t.status !== "completed" || (!t.media?.length && !t.text)) {
      thread.append(
        el(
          "p",
          t.status === "completed"
            ? "No media returned. Try a more specific request."
            : t.status,
        ),
      );
      thread.append(
        button("Reuse prompt", () => {
          box.value = t.prompt;
          setRef(t.ref);
        }),
      );
    }
  }
  if (follow) thread.scrollTop = thread.scrollHeight;
}
// A newer action invalidates previous polls. Retries reuse the saved mutation key.
async function run(c, t, req) {
  const generation = (t.generation = (t.generation || 0) + 1);
  t.request = req;
  delete t.issue;
  if (req.action !== "read") t.phase = "sending";
  save();
  if (current === c && req.action !== "read") render();
  try {
    const data = await request("task", req);
    if (generation !== t.generation) return;
    delete t.error;
    delete t.retry;
    Object.assign(t, data);
    c.remote = t.conversation;
    if (active(t) && t.phase !== "waiting_for_input" && !t.retry) {
      t.request = { action: "read", id: t.id };
      setTimeout(() => {
        if (generation === t.generation) run(c, t, t.request);
      }, 1400);
    }
  } catch (e) {
    if (generation === t.generation) t.issue = e.message;
  }
  save();
  if (current === c) render();
}
box.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("#composer").requestSubmit();
  }
};
$("#composer").onsubmit = (e) => {
  e.preventDefault();
  const prompt = box.value.trim();
  if (!prompt || active(current?.turns.at(-1))) return;
  if (!current) {
    current = { name: prompt.slice(0, 48), turns: [] };
    chats.unshift(current);
  }
  const c = current,
    t = { prompt, ref: reference, local: uid() };
  c.turns.push(t);
  reference = null;
  box.value = "";
  if (!live) {
    const n =
      t.ref?.n ??
      (/perfume|product|bottle/i.test(prompt)
        ? 1
        : /lemon|citrus|fruit/i.test(prompt)
          ? 2
          : 0);
    const hue = (t.ref?.hue || 0) + (t.ref ? 65 : offset * 35);
    t.media = [{ url: art(n, hue), type: "image/svg+xml", n, hue }];
    t.status = "completed";
    t.text = "Local illustration · " + examples[n][0] + " · No AI used";
    save();
  } else {
    const ratio = $("#ratio").value;
    const instruction =
      "Create or edit one " +
      $("#kind").value.toLowerCase() +
      (ratio === "Auto" ? "" : " at aspect ratio " + ratio) +
      ". " +
      prompt;
    run(c, t, {
      action: "create",
      conversation: c.remote,
      prompt: cloud ? prompt : instruction,
      ratio,
      ref: t.ref,
      key: uid(),
    });
  }
  render(true);
};
choose(chats[0]);
for (const c of chats) {
  const t = c.turns.at(-1);
  if (cloud && active(t)) {
    t.issue = "A request was interrupted. Retrying can use additional quota.";
    render();
  } else if (active(t) && !t.issue && t.request)
    run(
      c,
      t,
      t.id && t.phase !== "sending" ? { action: "read", id: t.id } : t.request,
    );
}
