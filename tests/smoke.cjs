// Run in a disposable test profile only. No user data is needed.
const { chromium } = require("playwright"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const ext = fs.mkdtempSync(
  path.join(require("node:os").tmpdir(), "forme-test-"),
);
fs.cpSync(path.resolve("Chrome"), ext, { recursive: true });
const file = path.join(ext, "manifest.json"),
  manifest = JSON.parse(fs.readFileSync(file));
// Test profile only. Headless Chromium cannot click the toolbar to grant activeTab.
if (!process.env.STOCK) manifest.host_permissions.push("<all_urls>");
if (!process.env.STOCK) fs.writeFileSync(file, JSON.stringify(manifest));
let ctx,
  child,
  seq = 0;
const site = require("node:http").createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/html" });
  res.end(
    '<title>ForMe test</title><input placeholder="Your topic"><button onclick="document.querySelector(\'p\').innerText=document.querySelector(\'input\').value">Show</button><p>Ready</p><input type="password">',
  );
});
const delay = (n) => new Promise((r) => setTimeout(r, n));
async function main() {
  site.listen(0, "127.0.0.1");
  ctx = await chromium.launchPersistentContext("", {
    channel: "chromium",
    headless: true,
    args: ["--disable-extensions-except=" + ext, "--load-extension=" + ext],
  });
  const tab = ctx.pages()[0];
  const url = "http://localhost:" + site.address().port;
  await tab.goto(url);
  const sw =
    ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const panel = await ctx.newPage();
  await panel.goto(
    new URL(sw.url()).origin.replace(
      /^null$/,
      "chrome-extension://hkifpofpgicehgmaghihhcmcldghabbd",
    ) + "/panel.html",
  );
  await panel.waitForSelector("#toggle:enabled");
  if (process.env.PREVIEW)
    await panel.locator("body").screenshot({ path: process.env.PREVIEW });
  const key = await sw.evaluate(
    async () => (await chrome.storage.local.get("key")).key,
  );
  child = spawn(process.execPath, ["Desktop/server.cjs"], {
    env: { ...process.env, FORME_KEY: key },
    stdio: ["pipe", "pipe", "inherit"],
  });
  const queue = new Map();
  require("node:readline")
    .createInterface({ input: child.stdout })
    .on("line", (line) => {
      const { id, result } = JSON.parse(line);
      queue.get(id)?.(result);
    });
  function rpc(method, params) {
    const id = ++seq;
    return new Promise((resolve) => {
      queue.set(id, resolve);
      child.stdin.write(
        JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n",
      );
    });
  }
  assert.equal(
    (await rpc("initialize", { protocolVersion: "2025-06-18" }))
      .protocolVersion,
    "2025-06-18",
  );
  assert.equal((await rpc("tools/list")).tools[0].name, "browser");
  assert.equal(
    (await fetch("http://127.0.0.1:37491/bridge", { method: "POST" })).status,
    403,
  );
  async function act(action, extra = {}, approval) {
    const p = rpc("tools/call", {
      name: "browser",
      arguments: { action, ...extra },
    });
    if (approval) {
      await panel.waitForSelector("#review:visible", { timeout: 5000 });
      await panel.click("#" + approval);
      await panel.waitForSelector("#review", {
        state: "hidden",
        timeout: 5000,
      });
    }
    const r = await p;
    console.log(action, r.isError ? r.content[0].text : "ok");
    if (r.content[0].type === "image") return r.content[0].data;
    try {
      return JSON.parse(r.content[0].text);
    } catch {
      return { error: r.content[0].text };
    }
  }
  await panel.selectOption("#mode", "smart");
  await panel.click("#toggle");
  await delay(900);
  const list = await act("list");
  assert.equal(list.mode, "smart");
  const id = list.tabs.find((t) => t.title === "ForMe test").id;
  assert.equal((await act("open", { url })).tab, id);
  assert.equal((await act("list")).tabs.length, 1);
  const other = await act("open", { url: url + "/other" }, "allow");
  assert.equal(other.reused, false);
  assert.equal((await act("open", { url: url + "/other" })).tab, other.tab);
  assert.ok((await act("close", { tab: other.tab }, "allow")).ok);

  if (!process.env.STOCK) {
    await ctx.route("https://flow.google.com/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: `<title>Local test editor</title><div role="textbox" contenteditable="true" aria-label="What do you want to create?"></div><button aria-label="Start generation" onpointerdown="this.dataset.ready=1" onclick="if(this.dataset.ready && document.querySelector('div').innerText==='lotus')document.querySelector('p').innerText='Queued'">Go</button><p>Idle</p>`,
      }),
    );
    const demo = await ctx.newPage();
    await demo.goto("https://flow.google.com/project/fixture");
    const fid = (await act("list")).tabs.find(
      (t) => t.title === "Local test editor",
    ).id;
    await act("focus", { tab: fid });
    const field = { tab: fid, ref: 0 },
      btn = { tab: fid, ref: 1 };
    await act("read", { tab: fid });
    assert.ok((await act("type", { ...field, text: "lotus" }, "deny")).error);
    await panel.locator("summary").first().click();
    await panel.check("#flow");
    await delay(550);
    await act("focus", { tab: fid });
    assert.ok((await act("click", btn)).error);
    assert.equal(
      (await act("type", { ...field, text: "lotus" })).performed,
      "type",
    );
    await act("read", { tab: fid });
    assert.match((await act("click", btn)).status, /progress/);
    assert.ok((await act("click", btn)).error);
    assert.equal(await demo.textContent("p"), "Queued");
    await demo.close();
    console.log("Flow fixture PASS");
    await panel.click("#practice")
    await delay(500)
    const practice=await act("list")
    assert.equal(practice.mode,"practice")
    const tid=practice.tabs[0].id
    await act("read",{tab:tid})
    assert.equal((await act("type",{tab:tid,ref:0,text:"pink lotus"})).performed,"type")
    await act("read",{tab:tid})
    assert.match((await act("click",{tab:tid,ref:1})).status,/progress/)
    await ctx.pages().find(p=>p.url().endsWith("/practice.html")).close()
    console.log("Practice PASS")
  }
  await ctx.route("https://labs.google/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: "<title>Flow fixture</title>",
    }),
  );
  const flow = "https://labs.google/fx/tools/flow";
  const project = await ctx.newPage();
  await project.goto("https://labs.google/fx/en/tools/flow/project/demo");
  const projectId = (await act("list")).tabs.find(
    (t) => t.title === "Flow fixture",
  ).id;
  assert.equal(
    (await act("open", { url: "https://flow.google.com/" })).tab,
    projectId,
  );
  await project.close();
  await delay(700);
  const fresh = await act("open", { url: flow });
  assert.equal(fresh.reused, false);
  for (let i = 0; i < 40; i++) {
    await delay(350);
    const settled = await sw.evaluate(async (id) => {
      const t = await chrome.tabs.get(id);
      return !t.pendingUrl && t.status === "complete";
    }, fresh.tab);
    if (settled) break;
  }
  assert.equal((await act("open", { url: flow })).tab, fresh.tab);
  assert.ok((await act("close", { tab: fresh.tab }, "allow")).ok);
  if (process.env.STOCK) {
    const denied = await act("read", { tab: id }, "deny");
    assert.ok(denied.error);
    await panel.click("#toggle");
    await panel.selectOption("#mode", "ask");
    await panel.click("#toggle");
    await delay(800);
    assert.ok((await act("open", { url })).ask);
    assert.equal((await act("open", { url, choice: "reuse" })).tab, id);
    await panel.click("#toggle");
    console.log("PASS stock permissions");
    return;
  }
  const read = await act("read", { tab: id });
  assert.equal(read.controls.length, 2);
  await act("type", { tab: id, ref: 0, text: "hello" }, "allow");
  await act("click", { tab: id, ref: 1 }, "deny");
  assert.equal(await tab.textContent("p"), "Ready");
  await act("click", { tab: id, ref: 1 }, "allow");
  assert.equal(await tab.textContent("p"), "hello");
  await act("focus", { tab: id });
  assert.ok((await act("screenshot", { tab: id }, "allow")).length > 200);
  await panel.click("#toggle");
  await panel.selectOption("#mode", "new");
  await panel.click("#toggle");
  await delay(750);
  assert.equal((await act("list")).tabs.length, 0);
  const opened = await act("open", { url }, "allow");
  assert.ok(opened.tab);
  await delay(400);
  assert.equal((await act("list")).tabs.length, 1);
  assert.ok((await act("close", { tab: opened.tab }, "allow")).ok);
  await panel.click("#toggle");
  console.log("PASS");
}
const timer = setTimeout(() => process.exit(2), 50000);
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    clearTimeout(timer);
    child?.kill();
    await ctx?.close();
    site.close();
  });
