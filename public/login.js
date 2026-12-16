import { art } from "./art.js";
const form = document.querySelector("#login"),
  notice = document.querySelector("#notice"),
  submit = form.querySelector("button");
document.querySelector("#landscape").src = art(0);
export let config;
const channel =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel("muse-auth")
    : null;
if (channel) channel.onmessage = () => location.reload();
async function session(path, body) {
  const r = await fetch("/api/" + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    ...(body && {
      method: "POST",
      headers: { "X-Muse": "1", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (path === "config" && r.status === 401) return null;
  const data = await r.json().catch(() => {
    throw Error("Studio unavailable. Reload to retry.");
  });
  if (!r.ok) throw Error(data.error || "Connection failed.");
  return data;
}
async function start() {
  try {
    config = await session("config");
    if (config) {
      await import("./app.js");
      document.body.classList.remove("locked");
    }
    notice.textContent = "";
  } catch (e) {
    notice.textContent = e.name === "TimeoutError" ? "Connection timed out. Try signing in again." : e.message;
  }
  submit.disabled = false;
}
form.onsubmit = async (e) => {
  e.preventDefault();
  submit.disabled = true;
  notice.textContent = "Signing in…";
  try {
    await session("login", {
      user: form.querySelector("#username").value,
      password: form.querySelector("#password").value,
    });
    form.reset();
    await start();
    if (!config) notice.textContent = "Enable cookies to sign in.";
  } catch (e) {
    notice.textContent = e.name === "TimeoutError" ? "Connection timed out. Try signing in again." : e.message;
  } finally {
    submit.disabled = false;
  }
};
document.querySelector("#logout").onclick = async () => {
  try {
    await session("logout", {});
    channel?.postMessage("logout");
    location.reload();
  } catch {
    alert("Sign-out failed. Reconnect and retry.");
  }
};
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
start();
