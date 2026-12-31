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
if (!process.env.STOCK) {
  manifest.host_permissions.push("<all_urls>");
  manifest.permissions.push("downloads");
  delete manifest.optional_permissions;
}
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
    downloadsPath: fs.mkdtempSync(
      path.join(require("node:os").tmpdir(), "forme-downloads-"),
    ),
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
        body: `<title>Local test editor</title>
<section><div role="textbox" contenteditable="true" aria-label="What do you want to create?"></div>
<button aria-label="Start generation" onclick="send()">Go</button>
<button aria-pressed="false" onclick="this.setAttribute('aria-pressed','true')">Video</button>
<button aria-pressed="true">Ingredients</button>
<button aria-pressed="true">16:9</button>
<button aria-pressed="true">x1</button>
<button aria-pressed="false" onclick="this.setAttribute('aria-pressed','true')">Veo Test</button></section>
<p>Idle</p><article></article>
<script>
let count=0
const field=document.querySelector('div')
field.ondrop=e=>{e.preventDefault();for(const f of e.dataTransfer.files){const img=document.createElement('img');img.src=URL.createObjectURL(f);field.parentElement.append(img)}}
function send(){
 document.querySelector('p').innerText="Queued "+(++count)
 const card=document.querySelector('article')
 card.setAttribute('aria-label',field.innerText)
 const player=document.createElement('video')
 const bytes=Uint8Array.from(atob("${fs.readFileSync("tests/sample.webm").toString("base64")}"),c=>c.charCodeAt(0))
 player.src=URL.createObjectURL(new Blob([bytes],{type:"video/webm"}));player.controls=true;card.append(player)
}
</script>`,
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
    assert.ok((await act("click", btn)).error);
    const params = {
      tab: fid,
      kind: "video",
      model: "Veo Test",
      aspect: "16:9",
      outputs: 1,
      references: 1,
      download: true,
      text: "lotus in sunlight — a long take",
    };
    assert.ok((await act("flow_prepare", params)).error);
    const fileData = fs.readFileSync("Chrome/icon128.png").toString("base64");
    await sw.evaluate(
      async (x) =>
        chrome.storage.session.set({
          staged: {
            tab: x.fid,
            url: x.url,
            time: Date.now(),
            files: [{ name: "lotus.png", type: "image/png", data: x.fileData }],
          },
        }),
      { fid, url: demo.url(), fileData },
    );
    assert.ok(
      (await act("flow_prepare", { ...params, model: "Veo Unavailable" }))
        .error,
    );
    assert.equal(await demo.textContent("p"), "Idle");
    const draft = await act("flow_prepare", params);
    assert.equal(draft.fullPrompt, params.text);
    const args = { tab: fid, token: draft.token, text: params.text };
    assert.ok((await act("flow_submit", { ...args, text: "lotus" })).error);
    await demo.locator("div").fill("truncated");
    assert.ok((await act("flow_submit", args)).error);
    assert.equal(await demo.textContent("p"), "Idle");
    await demo.locator("div").fill(args.text);
    assert.equal(
      (await act("flow_submit", args)).state,
      "submission_attempted",
    );
    assert.ok((await act("flow_submit", args)).error);
    assert.equal(await demo.textContent("p"), "Queued 1");
    await panel.waitForFunction(
      () =>
        document.getElementById("jobState").textContent.includes("downloaded"),
      null,
      { timeout: 16000 },
    );
    console.log("Download completed before polling");
    let result = await act("flow_status", args);
    for (let i = 0; i < 10 && result.state === "downloading"; i++) {
      await delay(350);
      result = await act("flow_status", args);
    }
    console.log(result);
    assert.equal(result.state, "downloaded");
    assert.equal(result.bytes, fs.statSync("tests/sample.webm").size);
    await demo.close();
    console.log("Flow fixture PASS");
    await panel.click("#practice");
    await delay(500);
    const practice = await act("list");
    assert.equal(practice.mode, "practice");
    const tid = practice.tabs[0].id;
    await act("read", { tab: tid });
    assert.equal(
      (await act("type", { tab: tid, ref: 0, text: "pink lotus" })).performed,
      "type",
    );
    await act("read", { tab: tid });
    assert.match((await act("click", { tab: tid, ref: 1 })).status, /progress/);
    await ctx
      .pages()
      .find((p) => p.url().endsWith("/practice.html"))
      .close();
    console.log("Practice PASS");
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
  assert.ok((await act("wait_for", { tab: id, text: "Ready" })).found);
  assert.equal(
    (await act("key", { tab: id, ref: 0, text: "ArrowDown" }, "allow"))
      .attempted,
    "key",
  );
  assert.equal(
    (await act("hover", { tab: id, ref: 1 }, "allow")).attempted,
    "hover",
  );
  assert.equal(
    (await act("drag", { tab: id, ref: 0, target: 1 }, "allow")).attempted,
    "drag",
  );
  await act("type", { tab: id, ref: 0, text: "hello" }, "allow");
  await act("click", { tab: id, ref: 1 }, "deny");
  assert.equal(await tab.textContent("p"), "Ready");
  await act("click", { tab: id, ref: 1 }, "allow");
  assert.equal(await tab.textContent("p"), "hello");
  await tab.evaluate(() => {
    const input = document.createElement("input");
    input.type = "file";
    document.body.append(input);
  });
  await sw.evaluate(async (x) => chrome.storage.session.set({ staged: x }), {
    tab: id,
    url: tab.url(),
    time: Date.now(),
    files: [
      {
        type: "image/png",
        name: "one.png",
        data: fs.readFileSync("Chrome/icon128.png").toString("base64"),
      },
    ],
  });
  const uploadRef = (await act("read", { tab: id })).controls.find(
    (n) => n.kind === "file",
  ).ref;
  assert.equal(
    (await act("upload", { tab: id, ref: uploadRef }, "allow")).attempted,
    "upload",
  );
  assert.equal(
    await tab.locator("input[type=file]").evaluate((el) => el.files[0].name),
    "one.png",
  );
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
const timer = setTimeout(() => process.exit(2), 120000);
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
