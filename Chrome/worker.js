importScripts("page.js", "project.js", "jobs.js");
const local = chrome.storage.local,
  session = chrome.storage.session;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let running = false,
  mode = "smart",
  status = "Stopped",
  pending,
  loop = false,
  epoch = 0,
  request;
let flow = false;
let auto = false,
  sites = [];
const created = new Set(),
  history = [];
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
const ready = (async () => {
  await local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  let { key } = await local.get("key");
  if (!key) {
    key = hex(crypto.getRandomValues(new Uint8Array(32)));
    await local.set({ key });
  }
  const prefs = await session.get(["running", "mode", "created"]);
  const settings = await local.get(["auto", "sites", "mode", "flow"]);
  flow = settings.flow === true;
  auto = !!settings.auto;
  sites = settings.sites || [];
  mode = prefs.mode || settings.mode || "smart";
  for (const id of prefs.created || []) created.add(id);
  running = prefs.running ?? auto;
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
})();
async function sign(data) {
  return hex(
    await crypto.subtle.sign(
      "HMAC",
      await ready,
      new TextEncoder().encode(data),
    ),
  );
}
async function exchange(value = {}) {
  const nonce = crypto.randomUUID(),
    body = JSON.stringify({ nonce, time: Date.now(), ...value });
  request = new AbortController();
  const r = await fetch("http://127.0.0.1:37491/bridge", {
    method: "POST",
    redirect: "error",
    credentials: "omit",
    headers: { "X-Forme": await sign(body) },
    body,
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(18000)]),
  });
  if (!r.ok) throw Error("Check pairing key");
  const raw = await r.text();
  if (
    (await sign(raw)) !== r.headers.get("X-Forme") ||
    JSON.parse(raw).nonce !== nonce
  )
    throw Error("Invalid reply");
  return JSON.parse(raw);
}
function badge(text) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({
    color: text === "!" ? "#bc450d" : "#087568",
  });
}
function check(ok, message) {
  if (!ok) throw Error(message);
}
function web(url) {
  const u = new URL(url);
  check(
    ["http:", "https:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      u.hostname !== "127.0.0.1",
    "Use a normal web page",
  );
  return u;
}
function review(job, details, origin) {
  return new Promise((resolve) => {
    const done = (ok) => {
      clearTimeout(timer);
      pending = null;
      badge(running ? "ON" : "");
      resolve(ok);
    };
    const timer = setTimeout(
      () => done(false),
      Math.max(0, job.expires - Date.now()),
    );
    pending = { done, id: job.id, details, origin };
    badge("!");
    if (details.action !== "screenshot")
      chrome.action.openPopup?.().catch(() => {});
  });
}
const practice = chrome.runtime.getURL("practice.html");
const eligible = (t) =>
  !t.incognito &&
  /^https?:/.test(t.url) &&
  !t.url.startsWith("http://127.0.0.1") &&
  (mode !== "new" || created.has(t.id));
async function run(job) {
  const a = job.args,
    k = a.action,
    id = a.tab,
    start = epoch;
  const active = () =>
    check(
      running && start === epoch && Date.now() < job.expires,
      "Stopped or expired",
    );
  active();
  if (k === "wait") {
    await sleep(Math.max(0, Math.min(a.amount || 1000, 5000)));
    return { ok: true };
  }
  const practiceTab = (await chrome.tabs.query({ url: practice })).find(
    (t) => t.url === practice && !t.incognito,
  );
  if (practiceTab) {
    if (k === "list")
      return {
        mode: "practice",
        tabs: [
          {
            id: practiceTab.id,
            title: "ForMe Practice",
            active: practiceTab.active,
          },
        ],
      };
    check(
      id === practiceTab.id && ["read", "type", "click", "focus"].includes(k),
      "Practice is open. Only the practice tab is available.",
    );
  }
  if (k === "list")
    return {
      mode,
      tabs: (await chrome.tabs.query({ windowType: "normal" }))
        .filter(eligible)
        .map((t) => ({
          id: t.id,
          title: t.title,
          origin: new URL(t.url).origin,
          active: t.active,
          group: t.groupId,
        })),
    };
  if (k === "open") {
    const target = web(a.url),
      url = target.href;
    const normalize = (u) => {
      let path = u.pathname.replace(/\/+$/, "");
      if (u.hostname === "labs.google")
        path = path.replace(
          /^\/fx\/[a-z]{2}(?:-[a-z]{2})?\/tools\/flow(?=\/|$)/i,
          "/fx/tools/flow",
        );
      return path;
    };
    const matches = (await chrome.tabs.query({ windowType: "normal" }))
      .map((t) => ({ ...t, url: t.pendingUrl || t.url }))
      .filter(eligible)
      .filter((t) => {
        const u = new URL(t.url),
          p = normalize(target),
          q = normalize(u);
        const flowRoot = (v, path) =>
          (v.origin === "https://flow.google.com" && !path) ||
          (v.origin === "https://labs.google" && path === "/fx/tools/flow");
        const flowTab =
          u.origin === "https://flow.google.com" ||
          (u.origin === "https://labs.google" &&
            (q === "/fx/tools/flow" || q.startsWith("/fx/tools/flow/")));
        return (
          ((flowRoot(target, p) && flowTab) ||
            (u.origin === target.origin &&
              (q === p || q.startsWith(p + "/")))) &&
          (!target.search || target.search === u.search) &&
          (!target.hash || target.hash === u.hash)
        );
      })
      .sort(
        (x, y) =>
          Number(y.url === url) - Number(x.url === url) ||
          Number(y.active) - Number(x.active) ||
          y.lastAccessed - x.lastAccessed,
      );
    const match = matches[0];
    if (mode === "ask" && !["reuse", "new"].includes(a.choice))
      return {
        mode,
        matching: matches.map((t) => ({ tab: t.id, title: t.title })),
        ask: match
          ? "Ask in chat: reuse this tab or open a new one?"
          : "Ask in chat: no match. Open new?",
      };
    if (
      match &&
      (mode === "smart" || (a.choice === "reuse" && mode === "ask"))
    ) {
      active();
      await chrome.windows.update(match.windowId, { focused: true });
      active();
      await chrome.tabs.update(match.id, { active: true });
      return { tab: match.id, reused: true, title: match.title };
    }
    if (mode === "ask" && a.choice === "reuse")
      return { error: "No matching tab. Ask to open a new one." };
    const simple =
      target.protocol === "https:" &&
      !target.search &&
      !target.hash &&
      (!normalize(target) ||
        (target.hostname === "labs.google" &&
          normalize(target) === "/fx/tools/flow"));
    if (mode !== "smart" || !simple)
      check(
        await review(job, { action: "Open new tab", url }),
        "Denied or timed out",
      );
    active();
    const t = await chrome.tabs.create({ url });
    created.add(t.id);
    await session.set({ created: [...created] });
    return { tab: t.id, reused: false };
  }
  check(Number.isInteger(id), "Specify tab ID");
  const t = await chrome.tabs.get(id);
  const demo = t.url === practice && id === practiceTab?.id;
  check(demo || eligible(t), "Tab outside current mode");
  if (
    k === "navigate" &&
    mode === "smart" &&
    web(a.url).origin !== web(t.url).origin
  )
    return run({ ...job, args: { action: "open", url: a.url } });
  const u = demo ? new URL(t.url) : web(t.url),
    origin = u.protocol + "//" + u.hostname + "/*";
  const isFlow =
    demo ||
    (u.origin === "https://flow.google.com" &&
      u.pathname.startsWith("/project/"));
  if (k.startsWith("flow_")) {
    check(isFlow && !demo && !t.pendingUrl, "Open a Flow project first.");
    return managedJob(a, job, t, origin, active);
  }
  let files = [];
  if (k === "upload") {
    const { staged } = await session.get("staged");
    check(
      staged &&
        staged.tab === id &&
        staged.url === t.url &&
        Date.now() - staged.time < 900000,
      "Choose images for this exact page in Flow studio first.",
    );
    files = staged.files;
  }
  const script = async (preview, autoFlow = false) => {
    active();
    if (demo)
      return chrome.runtime.sendMessage({
        practiceId: id,
        args: {
          ...a,
          files: preview ? [] : files,
          mode,
          expected: practice,
          preview,
          isFlow,
          autoFlow,
          sessionId: epoch,
        },
      });
    const [r] = await chrome.scripting.executeScript({
      target: { tabId: id },
      func: page,
      args: [
        {
          ...a,
          files: preview ? [] : files,
          mode,
          expected: t.url,
          preview,
          isFlow,
          autoFlow,
          sessionId: epoch,
        },
      ],
    });
    check(r.result, "Page changed or control unavailable. Read again.");
    return r.result;
  };
  if (k === "focus") {
    active();
    await chrome.windows.update(t.windowId, { focused: true });
    active();
    await chrome.tabs.update(id, { active: true });
    return { tab: id };
  }
  const needs = [
    "key",
    "upload",
    "hover",
    "drag",
    "wait_for",
    "read",
    "scroll",
    "click",
    "type",
    "select",
    "screenshot",
  ].includes(k);
  const granted =
    demo ||
    (needs && (await chrome.permissions.contains({ origins: [origin] })));
  if (["read", "scroll", "wait_for"].includes(k) && granted && mode !== "ask")
    return script(false);
  let detail = { action: k, tab: id, site: u.origin, title: t.title };
  if (
    ["click", "type", "select", "key", "upload", "hover", "drag"].includes(k)
  ) {
    const preview = await script(true);
    if (preview.error) return preview;
    Object.assign(detail, preview, { text: a.text });
    if (files.length) detail.images = files.map((f) => f.name);
  }
  if (
    isFlow &&
    granted &&
    mode !== "ask" &&
    flow &&
    !t.pendingUrl &&
    detail.flowAction
  ) {
    if (!t.active) {
      active();
      await chrome.tabs.update(id, { active: true });
    }
    return script(false, true);
  }
  if (granted && mode !== "ask" && sites.includes(u.origin)) {
    const safeClick =
      k === "click" &&
      /^(next page|previous page|expand|collapse|show more|show less|zoom in|zoom out|preview|play|pause)$/i.test(
        detail.control,
      ) &&
      !detail.href;
    if (k === "type" || k === "select" || safeClick) return script(false);
  }
  if (k === "navigate") detail.destination = web(a.url).href;
  if (k === "group") detail.name = a.text;
  if (k === "screenshot")
    detail.warning =
      "First click the pinned ForMe icon on the focused tab. All visible content will be sent to Claude.";
  check(
    await review(job, detail, needs && !granted ? origin : null),
    "Denied or timed out",
  );
  const current = await chrome.tabs.get(id);
  check(current.url === t.url && !current.pendingUrl, "Tab changed");
  active();
  switch (k) {
    case "read":
    case "click":
    case "type":
    case "select":
    case "upload": {
      const result = await script(false);
      if (!result.error) await session.remove("staged");
      return result;
    }
    case "key":
    case "drag":
    case "hover":
    case "wait_for":
    case "scroll":
      return script(false);
    case "screenshot": {
      check(current.active, "Focus tab first");
      const image = await chrome.tabs.captureVisibleTab(t.windowId, {
        format: "jpeg",
        quality: 60,
      });
      const after = await chrome.tabs.get(id);
      check(
        after.active && after.url === t.url && image.length < 3800000,
        "Screen changed or too large",
      );
      return { image: image.split(",")[1] };
    }
    case "navigate":
      await chrome.tabs.update(id, { url: detail.destination });
      break;
    case "back":
      await chrome.tabs.goBack(id);
      break;
    case "reload":
      await chrome.tabs.reload(id);
      break;
    case "close":
      await chrome.tabs.remove(id);
      break;
    case "group": {
      const existing = (
        await chrome.tabGroups.query({
          windowId: t.windowId,
          title: a.text || "ForMe",
        })
      )[0];
      const groupId = await chrome.tabs.group({
        tabIds: [id],
        ...(existing ? { groupId: existing.id } : {}),
      });
      if (!existing)
        await chrome.tabGroups.update(groupId, {
          title: a.text || "ForMe",
          color: "cyan",
        });
      break;
    }
    default:
      throw Error("Unsupported action");
  }
  return { ok: true };
}
async function connect() {
  await ready;
  if (loop) return;
  loop = true;
  while (running) {
    const stamp = epoch;
    try {
      const j = await exchange(status === "Connected" ? {} : { hello: true });
      if (!running || stamp !== epoch) continue;
      status = "Connected";
      badge("ON");
      if (!j.id) continue;
      let result;
      try {
        const heartbeat = setInterval(
          () => chrome.runtime.getPlatformInfo().catch(() => {}),
          12000,
        );
        try {
          result = await run(j);
        } finally {
          clearInterval(heartbeat);
        }
      } catch (e) {
        result = { error: e.message };
      }
      if (stamp !== epoch)
        result = { error: "Stopped. Check browser before retrying." };
      history.unshift(
        new Date().toLocaleTimeString() +
          "  " +
          j.args.action +
          "  " +
          (result.error || "OK"),
      );
      history.length = Math.min(history.length, 8);
      await exchange({ id: j.id, result });
    } catch (e) {
      if (running) {
        status =
          e.message === "Failed to fetch" ? "Waiting for Desktop" : e.message;
        badge("…");
        await sleep(2500);
      }
    }
  }
  loop = false;
  status = "Stopped";
  badge("");
}
chrome.runtime.onMessage.addListener((m, s, respond) => {
  if (s.url !== chrome.runtime.getURL("panel.html")) return;
  ready.then(async () => {
    if (typeof m.auto === "boolean") {
      auto = m.auto;
      await local.set({ auto, mode: m.mode });
    }
    if (m.trust && web(m.trust).protocol === "https:") {
      sites = [...new Set([...sites, m.trust])];
      await local.set({ sites });
    }
    if (typeof m.flow === "boolean") {
      flow = m.flow;
      await local.set({ flow });
    }
    if (m.forget) {
      flow = false;
      await local.set({ flow });
      sites = [];
      await local.set({ sites });
    }
    if (m.start && !running) {
      epoch++;
      running = true;
      mode = m.mode;
      status = "Connecting";
      created.clear();
      await local.set({ mode });
      await session.set({ running, mode, created: [] });
      connect();
    }
    if (m.stop) {
      epoch++;
      running = false;
      status = "Stopped";
      request?.abort();
      pending?.done(false);
      badge("");
      auto = false;
      await local.set({ auto });
      jobState = "";
      await session.clear();
    }
    if (pending && m.id === pending.id) pending.done(m.allow === true);
    respond({
      flow,
      auto,
      sites,
      running,
      status,
      mode,
      history,
      jobState,
      review: pending && {
        id: pending.id,
        details: pending.details,
        origin: pending.origin,
      },
    });
  });
  return true;
});
chrome.runtime.onStartup.addListener(() => connect());
chrome.alarms.onAlarm.addListener(() => connect());
chrome.runtime.onInstalled.addListener(() =>
  chrome.alarms.create("resume", { periodInMinutes: 1 }),
);
connect();
