const el = (id) => document.getElementById(id);
let state,
  first = true;
const hints = {
  ask: "Choose existing or new in chat. Review each page read and change here.",
  smart:
    "Reuse matching tabs first. Open a new one if missing. Read approved sites again.",
  new: "Only tabs created by this session. Approved sites can be read again.",
};
function hint() {
  el("hint").textContent =
    hints[el("mode").value] +
    " Start shares tab titles and sites with Claude when listed.";
}
el("mode").onchange = hint;
async function refresh(msg = {}) {
  const s = await chrome.runtime.sendMessage(msg);
  const wasRunning = state?.running;
  state = s;
  el("state").textContent = s.status;
  el("jobState").textContent = s.jobState || "";
  el("state").className = s.status === "Connected" ? "live" : "";
  if (!el("flow").disabled) el("flow").checked = s.flow;
  el("auto").checked = s.auto;
  el("sites").textContent = s.sites.join("\n") || "No trusted sites";
  if (first || s.running) el("mode").value = s.mode;
  if (s.running && !wasRunning) el("setup").open = false;
  if (first && s.running) el("setup").open = false;
  first = false;
  el("mode").disabled = s.running;
  hint();
  el("toggle").disabled = false;
  el("toggle").textContent = s.running ? "Stop session" : "Start session";
  el("toggle").className = s.running ? "stop" : "";
  el("log").textContent = s.history.join("\n") || "No actions yet";
  el("review").hidden = !s.review;
  if (s.review) {
    el("setup").open = false;
    const value =
      JSON.stringify(s.review.details, null, 2) +
      (s.review.origin ? "\nGrant Chrome access to " + s.review.origin : "");
    if (el("details").textContent !== value) el("details").textContent = value;
  }
}
el("toggle").onclick = () =>
  refresh(
    state.running ? { stop: true } : { start: true, mode: el("mode").value },
  );
el("deny").onclick = () => refresh({ id: state.review.id, allow: false });
el("allow").onclick = async () => {
  const { origin, id } = state.review;
  try {
    const allow =
      !origin || (await chrome.permissions.request({ origins: [origin] }));
    await refresh({ id, allow });
  } catch (e) {
    el("error").textContent = e.message;
  }
};
el("copy").onclick = async () => {
  await navigator.clipboard.writeText(
    (await chrome.storage.local.get("key")).key,
  );
  el("copy").textContent = "Copied • keep private";
};
el("flow").onchange = async () => {
  const box = el("flow");
  box.disabled = true;
  try {
    const enabled =
      box.checked &&
      (await chrome.permissions.request({
        origins: ["https://flow.google.com/*"],
      }));
    await refresh({ flow: enabled });
    box.checked = enabled;
  } catch (e) {
    el("error").textContent = e.message;
  } finally {
    box.disabled = false;
  }
};
el("auto").onchange = () =>
  refresh({ auto: el("auto").checked, mode: el("mode").value });
el("forget").onclick = () => refresh({ forget: true });
el("trust").onclick = async () => {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const u = new URL(tab.url);
    if (u.protocol !== "https:") throw Error("Open an HTTPS site first.");
    if (
      await chrome.permissions.request({
        origins: ["https://" + u.hostname + "/*"],
      })
    )
      await refresh({ trust: u.origin });
  } catch (e) {
    el("error").textContent = e.message;
  }
};
refresh();
setInterval(() => refresh(), 500);

el("practice").onclick = async () => {
  const url = chrome.runtime.getURL("practice.html");
  const old = (await chrome.tabs.query({ url }))[0];
  if (old) await chrome.tabs.update(old.id, { active: true });
  else await chrome.tabs.create({ url });
};
const sessionFiles = chrome.storage.session;
async function showRefs() {
  const { staged } = await sessionFiles.get("staged");
  el("loaded").textContent = staged
    ? staged.files.map((f) => f.name).join("\n")
    : "No references selected";
}
el("refs").onchange = async () => {
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab.url.startsWith("https://"))
      throw Error("Choose images on the HTTPS tab where they will be used.");
    const input = [...el("refs").files];
    if (
      !input.length ||
      input.length > 3 ||
      input.reduce((n, f) => n + f.size, 0) > 5000000
    )
      throw Error("Select 1–3 images up to 5 MB combined.");
    const files = [];
    for (const file of input) {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
        throw Error("Unsupported file type.");
      const image = await createImageBitmap(file);
      image.close();
      const data = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result.split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
      files.push({ name: file.name, type: file.type, data });
    }
    await sessionFiles.set({
      staged: { tab: tab.id, url: tab.url, files, time: Date.now() },
    });
    el("error").textContent = "";
  } catch (e) {
    await sessionFiles.remove("staged");
    el("error").textContent = e.message;
  }
  await showRefs();
};
el("clearRefs").onclick = async () => {
  el("refs").value = "";
  await sessionFiles.remove("staged");
  await showRefs();
};
const downloadPermission = { permissions: ["downloads"] };
function showDownload(ok) {
  el("downloads").textContent = ok
    ? "Download access enabled"
    : "Enable verified downloads";
  el("downloads").disabled = ok;
}
el("downloads").onclick = async () =>
  showDownload(await chrome.permissions.request(downloadPermission));
chrome.permissions.contains(downloadPermission).then(showDownload);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "session" && changes.staged) showRefs();
});
showRefs();
