const $ = (id) => document.getElementById(id);
const setup = !!$("save");
const files = [
  "labels.js",
  ...BA.langs.flatMap((l) => [0, 1].map((i) => "audio/" + l + i + ".js")),
  "guide.js",
];
const player = new Audio();
let lang = "mr",
  tab,
  origin,
  reg;
const t = (k) => BA.text[k][BA.langs.indexOf(lang)];
function render() {
  document.documentElement.lang = lang;
  $("lang").value = lang;
  document
    .querySelectorAll("[data-t]")
    .forEach((el) => (el.textContent = t(el.dataset.t)));
  if (reg) $("access").textContent = t("remove");
}
function status(k) {
  $("status").textContent = k ? t(k) : "";
}
async function send(action) {
  if (!tab) throw Error();
  try {
    return await chrome.tabs.sendMessage(
      tab.id,
      { type: "ba", lang, action },
      { frameId: 0 },
    );
  } catch {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files });
    return chrome.tabs.sendMessage(
      tab.id,
      { type: "ba", lang, action },
      { frameId: 0 },
    );
  }
}
async function run(action) {
  player.pause();
  if (action === "stop") {
    await chrome.storage.local.set({ paused: true });
    status("muted");
    await send(action).catch(() => {});
    return;
  }
  try {
    if (action === "start")
      await chrome.storage.local.set({ lang, paused: false });
    const result = await send(action);
    status(result.current || "start");
  } catch {
    status("blocked");
  }
}
$("lang").onchange = async (e) => {
  player.pause();
  lang = e.target.value;
  render();
  status();
  if (!setup) await chrome.storage.local.set({ lang });
};
$("demo").onclick = () => {
  player.src = BA.audio[lang].test;
  player
    .play()
    .then(() => status("test"))
    .catch((e) => {
      if (e.name !== "AbortError") status("fail");
    });
};
async function init() {
  const prefs = await chrome.storage.local.get(["lang", "paused"]);
  if (BA.langs.includes(prefs.lang)) lang = prefs.lang;
  render();
  if (setup) {
    $("save").onclick = async () => {
      await chrome.storage.local.set({ lang });
      status("saved");
    };
    return;
  }
  for (const k of ["start", "stop", "repeat", "next"])
    $(k).onclick = () => run(k);
  const [active] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  if (!active?.url?.match(/^https?:\/\//)) {
    status("blocked");
    return;
  }
  tab = active;
  $("assist").disabled = false;
  $("assist").onclick = async () => {
    $("assist").disabled = true;
    try {
      const target = { tabId: tab.id };
      const [injected] = await chrome.scripting.executeScript({
        target,
        files: [...files, "rules.js", "bridge.js"],
      });
      const params = new URLSearchParams({
        id: String(tab.id),
        lang,
        doc: injected.documentId,
        origin: new URL(tab.url).origin,
      });
      await chrome.windows.create({
        url: chrome.runtime.getURL("assistant.html") + "#" + params,
        type: "popup",
        width: 466,
        height: 785,
        focused: true,
      });
      window.close();
    } catch {
      status("blocked");
      $("assist").disabled = false;
    }
  };
  const url = new URL(tab.url);
  origin = url.protocol + "//" + url.hostname + "/*";
  $("origin").textContent = origin;
  const access = $("access");
  reg = (await chrome.scripting.getRegisteredContentScripts()).find((r) =>
    r.matches.includes(origin),
  );
  render();
  access.disabled = false;
  access.onclick = async () => {
    access.disabled = true;
    try {
      if (reg) {
        await send("stop").catch(() => {});
        await chrome.scripting.unregisterContentScripts({ ids: [reg.id] });
        reg = null;
        await chrome.permissions.remove({ origins: [origin] });
        status("muted");
      } else {
        if (!(await chrome.permissions.request({ origins: [origin] }))) {
          status("blocked");
          return;
        }
        const registration = {
          id: "ba-" + crypto.randomUUID(),
          js: [...files, "auto.js"],
          matches: [origin],
          runAt: "document_idle",
          persistAcrossSessions: true,
        };
        await chrome.scripting.registerContentScripts([registration]);
        reg = registration;
        await run("start");
      }
    } catch {
      status("blocked");
    } finally {
      access.disabled = false;
      render();
    }
  };
  status(prefs.paused ? "muted" : "start");
}
init().catch(() => status("blocked"));
