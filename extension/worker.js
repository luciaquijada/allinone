import { privateUrl } from "./links.mjs";
const site = "https://allinone-quijadadev.vercel.app";
async function request(payload) {
  const res = await fetch(site + "/api/saves", {
    method: "POST",
    credentials: "include",
    redirect: "error",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(18000),
  });
  return { status: res.status, ...(res.ok ? await res.json() : {}) };
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.url !== chrome.runtime.getURL("popup.html")) return;
  async function run() {
    if (message.undo) return request({ undo: message.undo });
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const url = privateUrl(tab?.url);
    if (!url || new URL(url).origin === site) return { status: 422 };
    return request({ url, title: tab.title || "" });
  }
  run()
    .then(respond)
    .catch(() => respond({ status: 0 }));
  return true;
});
