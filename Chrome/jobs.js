async function projectCommand(a, job, t, origin, active) {
  const key = "flowJob" + t.id;
  const saved = await session.get([key, "staged"]);
  const rec = saved[key],
    prepare = a.action === "flow_prepare",
    submit = a.action === "flow_submit";
  check(
    prepare || submit || a.action === "flow_status",
    "Unknown Flow action.",
  );
  const allowed = await chrome.permissions.contains({ origins: [origin] });
  const autoRun = flow && mode !== "ask" && allowed;
  const needsDownload = prepare ? a.download === true : rec?.download;
  if (prepare && needsDownload && a.outputs > 1)
    throw Error("Choose one output for unambiguous downloads.");
  if (prepare && needsDownload)
    check(
      await chrome.permissions.contains({ permissions: ["downloads"] }),
      "In ForMe > Flow studio enable verified downloads first.",
    );
  const staged = saved.staged;
  if (prepare) {
    check(
      !rec?.sent || rec.done || Date.now() - rec.sent > 900000,
      "Pending generation. Check status before starting another.",
    );
    check(
      Number.isInteger(a.references) && a.references >= 0 && a.references <= 3,
      "Specify references from 0 to 3.",
    );
    check(
      (staged?.files.length || 0) === a.references,
      "Reference count mismatch. Select or clear files in Flow studio.",
    );
    if (staged)
      check(
        staged.tab === t.id &&
          staged.url === t.url &&
          Date.now() - staged.time < 900000,
        "Select references again for this exact project.",
      );
  } else {
    check(
      rec && rec.token === a.token && rec.url === t.url,
      "Wrong job or project.",
    );
    if (submit) check(!rec.sent, "Already attempted. Only check status.");
    if (rec.downloadId !== undefined) return downloadState(rec, key);
  }
  if (!autoRun && (a.action !== "flow_status" || !allowed || mode === "ask")) {
    check(
      await review(
        job,
        {
          action: a.action,
          project: t.title,
          site: origin,
          text: a.text,
          kind: a.kind || rec?.kind,
          model: a.model,
          aspect: a.aspect,
          outputs: a.outputs,
          duration: a.duration,
          referenceFiles: prepare
            ? staged?.files.map((f) => f.name)
            : undefined,
          download: needsDownload,
          warning: submit ? "May use Flow credits" : undefined,
        },
        allowed ? null : origin,
      ),
      "Review denied or expired.",
    );
  }
  active();
  if (!t.active && a.action !== "flow_status")
    await chrome.tabs.update(t.id, { active: true });
  const fresh = await chrome.tabs.get(t.id);
  check(fresh.url === t.url && !fresh.pendingUrl, "Project changed.");
  const token = prepare ? crypto.randomUUID() : rec.session;
  active();
  const [r] = await chrome.scripting.executeScript({
    target: { tabId: t.id },
    func: flowProject,
    args: [
      {
        action: a.action,
        kind: a.kind,
        token: a.token,
        download: needsDownload,
        text: a.text,
        references: a.references,
        options: {
          model: a.model,
          aspect: a.aspect,
          duration: a.duration,
          outputs: a.outputs,
        },
        expected: t.url,
        session: token,
        files: prepare ? staged?.files || [] : [],
      },
    ],
  });
  const result = r?.result;
  check(result, "Uncertain Flow response. Check the page before retrying.");
  if (result.error) return result;
  active();
  if (prepare) {
    await session.set({
      [key]: {
        token: result.token,
        session: token,
        url: t.url,
        kind: a.kind,
        download: needsDownload,
      },
    });
    if (staged) await session.remove("staged");
  } else if (submit) {
    rec.sent = Date.now();
    await session.set({ [key]: rec });
  } else if (result.state === "ready") {
    const url = new URL(result.mediaURL);
    delete result.mediaURL;
    if (!needsDownload) {
      rec.done = true;
      await session.set({ [key]: rec });
      return result;
    }
    check(
      await chrome.permissions.contains({ permissions: ["downloads"] }),
      "Download permission needed.",
    );
    if (url.protocol === "blob:" && url.origin === "https://flow.google.com") {
      check(
        !rec.attempted,
        "Blob download already attempted. Check downloads.",
      );
      rec.attempted = true;
      await session.set({ [key]: rec });
      const since = new Date(Date.now() - 500).toISOString();
      active();
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: t.id },
        func: async (expected, link, kind, token) => {
          if (location.href !== expected) return false;
          const media = Array.from(
            document.querySelectorAll(kind === "video" ? "video" : "img"),
          );
          if (!media.some((el) => (el.currentSrc || el.src) === link))
            return false;
          const response = await fetch(link, {
            method: "GET",
            headers: { Range: "bytes=0-31" },
          });
          const mime = response.headers.get("content-type")?.split(";")[0];
          await response.body?.cancel();
          if (
            !response.ok ||
            !mime?.startsWith(kind + "/") ||
            ![
              "video/webm",
              "video/mp4",
              "image/jpeg",
              "image/webp",
              "image/png",
            ].includes(mime)
          )
            return false;
          const a = document.createElement("a");
          a.href = link;
          a.download = "ForMe-" + token + "." + mime.split("/")[1];
          a.click();
          return true;
        },
        args: [t.url, url.href, rec.kind, rec.token],
      });
      check(
        result?.result,
        "No downloadable blob. Use the Flow download menu.",
      );
      for (let i = 0; i < 20; i++) {
        const rows = await chrome.downloads.search({
          url: url.href,
          startedAfter: since,
        });
        if (rows.length === 1) {
          rec.downloadId = rows[0].id;
          await session.set({ [key]: rec });
          return downloadState(rec, key);
        }
        await sleep(250);
      }
      return { error: "No unique download receipt. Check Chrome downloads." };
    }
    check(
      url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        (/^(flow\.google\.com|storage\.googleapis\.com)$/.test(url.hostname) ||
          /\.(googleusercontent\.com|googlevideo\.com|gstatic\.com)$/.test(
            url.hostname,
          )),
      "Matched result has no supported direct media link. Use Flow's download control manually.",
    );
    check(
      !rec.attempted,
      "Download already attempted. Check Chrome downloads.",
    );
    rec.attempted = true;
    await session.set({ [key]: rec });
    active();
    const ext =
      rec.kind === "video"
        ? /\.webm$/i.test(url.pathname)
          ? "webm"
          : "mp4"
        : /\.(png|jpe?g|webp)$/i.exec(url.pathname)?.[1] || "png";
    rec.downloadId = await chrome.downloads.download({
      url: url.href,
      filename: "ForMe/" + rec.kind + "-" + rec.token + "." + ext,
      conflictAction: "uniquify",
      saveAs: false,
    });
    await session.set({ [key]: rec });
    return downloadState(rec, key);
  }
  return result;
}
async function downloadState(rec, key) {
  const [item] = await chrome.downloads.search({ id: rec.downloadId });
  check(
    item && item.state !== "interrupted",
    "Download missing or interrupted. Check Chrome downloads.",
  );
  if (item.state !== "complete")
    return { state: "downloading", received: item.bytesReceived };
  check(
    item.exists &&
      item.bytesReceived > 0 &&
      item.mime?.startsWith(rec.kind + "/"),
    "Download cannot be verified as the expected media type.",
  );
  rec.done = true;
  await session.set({ [key]: rec });
  return {
    state: "downloaded",
    filename: item.filename.split(/[\\/]/).pop(),
    bytes: item.bytesReceived,
    mime: item.mime,
  };
}

let jobState = "";
const inFlight = new Map();
async function managedJob(a, job, t, origin, active) {
  const id = t.id;
  if (inFlight.has(id)) {
    const prior = inFlight.get(id);
    if (
      a.action === "flow_status" &&
      prior.token === a.token &&
      prior.action === a.action
    )
      return prior.task;
    return { error: "Job in progress. Wait for its status." };
  }
  const stamp = epoch;
  const task = projectCommand(a, job, t, origin, active);
  inFlight.set(id, { token: a.token, action: a.action, task });
  try {
    const result = await task;
    if (stamp !== epoch || !running) return { error: "Stopped." };
    jobState =
      "Flow • " +
      (result.error || result.state) +
      (result.filename ? "\n" + result.filename : "");
    if (result.state === "submission_attempted" && flow && mode !== "ask") {
      const until = Date.now() + 600000;
      const verify = () =>
        check(
          running && flow && epoch === stamp && Date.now() < until,
          "Monitoring stopped.",
        );
      const monitor = async () => {
        if (!running || !flow || epoch !== stamp) return;
        try {
          verify();
          const current = await chrome.tabs.get(id);
          check(
            current.url === t.url && !current.pendingUrl && eligible(current),
            "Project changed.",
          );
          check(
            await chrome.permissions.contains({ origins: [origin] }),
            "Site access changed.",
          );
          const stored = (await session.get("flowJob" + id))["flowJob" + id];
          if (stored?.token !== a.token || stored.done) return;
          const res = await managedJob(
            { action: "flow_status", tab: id, token: a.token },
            job,
            current,
            origin,
            verify,
          );
          if (["waiting", "downloading"].includes(res.state))
            setTimeout(monitor, 2500);
        } catch (e) {
          if (stamp === epoch) jobState = "Flow • " + e.message;
        }
      };
      setTimeout(monitor, 1800);
    }
    return result;
  } finally {
    inFlight.delete(id);
  }
}
