// Runs in the extension's isolated world. Keep all media URLs and drafts out of chat.
async function flowProject(a) {
  const fail = (message) => {
    throw Error(message);
  };
  try {
    if (
      location.href !== a.expected ||
      location.origin !== "https://flow.google.com" ||
      !location.pathname.startsWith("/project/")
    )
      fail("Project changed.");
    const all = (q, root = document) => [...root.querySelectorAll(q)];
    const pause = (ms) => new Promise((r) => setTimeout(r, ms));
    const visible = (n) =>
      n.isConnected &&
      n.getClientRects().length &&
      getComputedStyle(n).visibility !== "hidden";
    const text = (n) =>
      (n.getAttribute("aria-label") || n.innerText || n.title || "").trim();
    const normal = (s) =>
      s
        .replace(/\r\n?/g, "\n")
        .replace(/[\u200B\uFEFF]/g, "")
        .trim();
    const value = (e) => normal(e.isContentEditable ? e.innerText : e.value);
    const controls = () =>
      all(
        "button,[role=tab],[role=radio],[role=option],[role=menuitemradio]",
      ).filter(visible);
    const one = (list, what) =>
      list.length === 1
        ? list[0]
        : fail("Expected one " + what + ". Check the active Flow project.");
    const btn = () =>
      one(
        controls().filter((x) => /^start generation$/i.test(text(x))),
        "Start generation button",
      );
    const editor = () =>
      one(
        all("textarea,[contenteditable=true]").filter(
          (e) =>
            visible(e) &&
            !e.readOnly &&
            !e.disabled &&
            !e.parentElement.isContentEditable &&
            (/prompt|what do you want to create/i.test(
              [
                e.ariaLabel,
                e.placeholder,
                e.getAttribute("data-placeholder"),
                e.getAttribute("aria-placeholder"),
              ].join(" "),
            ) ||
              e.isContentEditable),
        ),
        "prompt editor",
      );
    const root = () => {
      let el = editor().parentElement;
      const b = btn();
      while (el && !el.contains(b)) el = el.parentElement;
      if (!el || el === document.body) fail("Cannot isolate the prompt area.");
      return el;
    };
    const selected = (n) =>
      n.matches(
        "[aria-pressed=true],[aria-selected=true],[aria-checked=true],[data-state=active],[data-state=checked]",
      );
    const selectedMode = () => {
      const choice = controls().filter(
        (n) => selected(n) && /^(image|video)s?$/i.test(text(n)),
      );
      if (choice.length === 1)
        return text(choice[0]).toLowerCase().replace(/s$/, "");
      const trigger = controls().find((n) =>
        /^settings trigger$/i.test(text(n)),
      );
      const s = trigger?.innerText || "";
      if (/\bveo\b|\bvideo\b/i.test(s) && !/image/i.test(s)) return "video";
      if (/nano banana|imagen|\bimage\b/i.test(s) && !/video/i.test(s))
        return "image";
      return "";
    };
    async function ensureMode(kind, ingredients) {
      if (selectedMode() === kind && !ingredients) return;
      const trigger = controls().find((n) =>
        /^settings trigger$/i.test(text(n)),
      );
      const choices = () =>
        controls().filter((n) =>
          new RegExp("^" + kind + "s?$", "i").test(text(n)),
        );
      let opened = false;
      if (!choices().length && trigger) {
        trigger.click();
        opened = true;
        await pause(450);
      }
      if (selectedMode() !== kind) {
        one(choices(), "mode option").click();
        await pause(500);
      }
      if (ingredients && kind === "video") {
        const opt = one(
          controls().filter((n) => /^ingredients$/i.test(text(n))),
          "Ingredients option",
        );
        if (!selected(opt)) {
          opt.click();
          await pause(450);
        }
      }
      if (opened && trigger.getAttribute("aria-expanded") === "true") {
        trigger.click();
        await pause(350);
      }
      if (selectedMode() !== kind)
        fail(
          "Cannot verify " +
            kind +
            " mode. Select it in Flow and retry preparation.",
        );
    }
    const clean = (s) =>
      String(s).toLowerCase().replace(/\s+/g, "").replace(/×/g, "x");
    const optionSelected = (key, val) => {
      const labels = controls()
        .filter(
          (n) =>
            selected(n) ||
            /^settings trigger$/i.test(text(n)) ||
            n.matches("[role=combobox]"),
        )
        .map((n) => clean(n.innerText || text(n)));
      return labels.some((s) =>
        key === "outputs"
          ? s.includes("x" + val) || s === String(val)
          : s === clean(val) ||
            (key === "model" && s.startsWith(clean(val) + "x")) ||
            (key === "aspect" && s.includes(clean(val))),
      );
    };
    const configure = async (options) => {
      const requested = Object.entries(options).filter(
        ([key, val]) => val !== null && val !== undefined && val !== "",
      );
      for (const [key, v] of requested) {
        if (
          key === "model" &&
          !/^(veo|nano banana|imagen|gemini|flow|lyria|google|pro|fast|lite|quality|standard|free|ultra)[a-z0-9. +()·/:–-]{0,70}$/i.test(
            v,
          )
        )
          fail("Unsupported model label. Read available models first.");
        if (key === "outputs" && (!Number.isInteger(v) || v < 1 || v > 4))
          fail("Invalid output count.");
        if (key === "aspect" && !/^\d{1,2}:\d{1,2}$/.test(v))
          fail("Specify an aspect ratio such as 16:9.");
        if (key === "duration" && !/^\d{1,3}\s*(s|seconds?)$/i.test(v))
          fail("Specify a duration such as 8s.");
      }
      const trigger = controls().find((n) =>
        /^settings trigger$/i.test(text(n)),
      );
      for (const [key, val] of requested) {
        if (optionSelected(key, val)) continue;
        if (trigger && trigger.getAttribute("aria-expanded") !== "true") {
          trigger.click();
          await pause(400);
        }
        if (optionSelected(key, val)) continue;
        const scope =
          document.querySelector(
            "[role=dialog],[role=menu],[role=listbox],[data-radix-popper-content-wrapper]",
          ) || root();
        const getOpts = () =>
          controls().filter(
            (n) => scope.contains(n) || n.closest("[role=listbox],[role=menu]"),
          );
        const matches = () =>
          getOpts().filter(
            (n) =>
              !n.disabled &&
              [clean(text(n)), clean(n.innerText)].some(
                (s) =>
                  s === clean(val) || (key === "outputs" && s === "x" + val),
              ),
          );
        if (!matches().length) {
          const selector = getOpts().filter(
            (n) =>
              n.matches("[role=combobox],[aria-haspopup=listbox]") &&
              clean(text(n)).includes(key),
          );
          if (selector.length === 1) {
            selector[0].click();
            await pause(400);
          }
        }
        const option = one(matches(), key + " option " + val);
        if (
          !option.matches(
            "[role=option],[role=radio],[role=tab],[role=menuitemradio],[aria-pressed],button",
          ) ||
          /buy|subscribe|upgrade|generate|delete|send|publish|payment|credit|purchase/i.test(
            text(option),
          )
        )
          fail("Unsupported setting control");
        option.click();
        await pause(450);
      }
      if (trigger?.getAttribute("aria-expanded") === "true") {
        trigger.click();
        await pause(350);
      }
      return requested;
    };
    const refs = () =>
      all("img", root()).filter(
        (n) => visible(n) && n.getBoundingClientRect().width >= 24,
      );
    const busy = () =>
      root().querySelector("[aria-busy=true],[role=progressbar]") ||
      /uploading|preparing upload|upload failed/i.test(root().innerText);
    const refKeys = () => refs().map((n) => n.currentSrc || n.src);
    const media = (kind) =>
      all(kind === "video" ? "video" : "img").filter(
        (n) => !n.closest("header,nav") && !!(n.currentSrc || n.src),
      );
    const src = (n) => n.currentSrc || n.src;
    const old = globalThis.__formeJob;
    if (a.action === "flow_prepare") {
      if (old?.sent && !old.finished && Date.now() - old.sent < 900000)
        fail("An earlier request is still unresolved. Check its status first.");
      globalThis.__formeJob = null;
      globalThis.__formeDraft = null;
      const prompt = normal(a.text || "");
      if (
        !prompt ||
        !["video", "image"].includes(a.kind) ||
        !Number.isInteger(a.references) ||
        a.references < 0 ||
        a.references > 3
      )
        fail("Specify full prompt, kind and reference count (0–3).");
      if (a.references !== a.files.length)
        fail(
          "Reference count mismatch. Select the requested images in ForMe first.",
        );
      await ensureMode(a.kind, a.references > 0);
      const settings = await configure(a.options || {});
      if (settings.some(([key, val]) => !optionSelected(key, val)))
        fail(
          "Requested settings could not be confirmed in Flow. Nothing submitted.",
        );
      if (refs().length || busy())
        fail(
          "Unexpected attachment or upload in progress. Clear old ingredients first.",
        );
      if (a.files.length) {
        const dt = new DataTransfer();
        for (const f of a.files) {
          const bytes = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
          dt.items.add(new File([bytes], f.name, { type: f.type }));
        }
        const target = editor();
        for (const event of ["dragenter", "dragover", "drop"])
          target.dispatchEvent(
            new DragEvent(event, {
              dataTransfer: dt,
              bubbles: true,
              cancelable: true,
              composed: true,
            }),
          );
        let ready = false;
        for (let i = 0; i < 40; i++) {
          await pause(350);
          if (
            refs().length === a.references &&
            refs().every((n) => n.complete && n.naturalWidth > 0) &&
            !busy()
          ) {
            ready = true;
            break;
          }
        }
        if (!ready)
          fail(
            "Reference previews not confirmed. Check the upload. Nothing submitted.",
          );
      }
      if (location.href !== a.expected) fail("Project changed during upload.");
      const e = editor();
      e.focus();
      if (e.isContentEditable) {
        const r = document.createRange();
        r.selectNodeContents(e);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        if (!document.execCommand("insertText", false, prompt))
          fail("Editor rejected input.");
      } else {
        Object.getOwnPropertyDescriptor(
          HTMLTextAreaElement.prototype,
          "value",
        ).set.call(e, prompt);
        e.dispatchEvent(new Event("input", { bubbles: true }));
        e.dispatchEvent(new Event("change", { bubbles: true }));
      }
      for (let i = 0; i < 3; i++) {
        await pause(350);
        if (
          value(editor()) !== prompt ||
          selectedMode() !== a.kind ||
          busy() ||
          refs().length !== a.references
        )
          fail(
            "Prompt, mode or attachment verification failed. Nothing submitted.",
          );
      }
      const token = crypto.randomUUID();
      globalThis.__formeJob = {
        token,
        url: location.href,
        kind: a.kind,
        prompt,
        refs: refKeys(),
        settings,
        created: Date.now(),
        session: a.session,
        requestedDownload: a.download === true,
      };
      return {
        state: "prepared",
        token,
        kind: a.kind,
        characters: prompt.length,
        references: a.references,
        fullPrompt: prompt,
        settings: Object.fromEntries(settings),
        next: "Compare with the entire intended prompt. Only if explicitly requested, call flow_submit with this token and the full intended text.",
      };
    }
    if (
      !old ||
      old.token !== a.token ||
      old.session !== a.session ||
      old.url !== location.href
    )
      fail(
        "Draft expired or project changed. Never retry a generation automatically.",
      );
    if (a.action === "flow_submit") {
      if (old.sent) fail("Already submitted. Use flow_status.");
      if (
        Date.now() - old.created > 300000 ||
        normal(a.text || "") !== old.prompt
      )
        fail("Final prompt differs or expired. Nothing submitted.");
      const verify = () => {
        if (
          location.href !== old.url ||
          value(editor()) !== old.prompt ||
          selectedMode() !== old.kind ||
          old.settings.some(([key, val]) => !optionSelected(key, val)) ||
          busy() ||
          JSON.stringify(refKeys()) !== JSON.stringify(old.refs) ||
          refs().some((n) => !n.complete || !n.naturalWidth)
        )
          fail("Draft, mode or references changed. Nothing submitted.");
      };
      verify();
      const b = btn();
      if (b.disabled || b.getAttribute("aria-disabled") === "true")
        fail("Flow is not ready.");
      b.scrollIntoView({ block: "nearest" });
      const rect = b.getBoundingClientRect(),
        clientX = rect.x + rect.width / 2,
        clientY = rect.y + rect.height / 2;
      if (!b.contains(document.elementFromPoint(clientX, clientY)))
        fail("Close the dialog covering Generate.");
      old.before = new Set(media(old.kind).map(src));
      old.initialText = document.body.innerText;
      old.previous = new Set(
        all("[role=alert],[role=progressbar]").map((n) => n.innerText),
      );
      old.sent = Date.now();
      for (const type of [
        "pointerdown",
        "mousedown",
        "pointerup",
        "mouseup",
        "click",
      ]) {
        if (!b.isConnected || b.disabled) break;
        verify();
        const E =
          type.startsWith("pointer") || type === "click"
            ? PointerEvent
            : MouseEvent;
        b.dispatchEvent(
          new E(type, {
            bubbles: true,
            composed: true,
            cancelable: true,
            view: window,
            clientX,
            clientY,
            button: 0,
            buttons: type.endsWith("down") ? 1 : 0,
            pointerId: 1,
            isPrimary: true,
            pointerType: "mouse",
            detail: 1,
          }),
        );
      }
      return {
        state: "submission_attempted",
        token: old.token,
        next: "Call flow_status. Do not send again.",
      };
    }
    if (!old.sent) fail("Not submitted.");
    const result = () => {
      const items = media(old.kind).filter(
        (n) =>
          !old.before.has(src(n)) &&
          visible(n) &&
          (old.kind === "video"
            ? n.readyState >= 1 && n.videoWidth > 0
            : n.complete && n.naturalWidth >= 256) &&
          !n.closest("[contenteditable=true]"),
      );
      const matches = items.filter((n) => {
        const card = n.closest(
          "article,[role=listitem],[data-media-id],[data-testid*=card],figure",
        );
        const labels = [
          n.alt,
          n.title,
          n.ariaLabel,
          card?.ariaLabel,
          card?.innerText,
          ...(card
            ? all("[title],[aria-label]", card).map(
                (el) => el.title || el.ariaLabel,
              )
            : []),
        ];
        return labels.some((x) => x && normal(x).includes(old.prompt));
      });
      return [...new Set(matches.map(src))];
    };
    for (let i = 0; i < 20; i++) {
      if (location.href !== old.url) fail("Project changed.");
      const matches = result();
      const prog = all("[role=progressbar],[aria-busy=true]").some(
        (n) => visible(n) && !old.previous.has(n.innerText),
      );
      if (
        prog ||
        (!/queued|generating|rendering/i.test(old.initialText) &&
          /queued|generating|rendering/i.test(document.body.innerText))
      )
        old.progress = true;
      if (matches.length > 1)
        fail("Several matching results. Choose the output manually.");
      if (matches.length === 1) {
        old.finished = true;
        if (old.output && old.output !== matches[0]) fail("Output changed.");
        old.output = matches[0];
        return {
          state: "ready",
          kind: old.kind,
          requestedDownload: old.requestedDownload,
          mediaURL: old.output,
        };
      }
      const alert = all("[role=alert]").find(
        (n) =>
          visible(n) &&
          !old.previous.has(n.innerText) &&
          /failed|error|limit|credits|blocked/i.test(n.innerText),
      );
      if (alert)
        return { state: "check_flow", message: alert.innerText.slice(0, 240) };
      await pause(350);
    }
    return {
      state: Date.now() - old.sent > 600000 ? "unverified" : "waiting",
      progressObserved: !!old.progress,
      elapsedSeconds: Math.round((Date.now() - old.sent) / 1000),
      next: "No uniquely matched playable result yet. Check Flow, never submit again automatically.",
    };
  } catch (e) {
    return { error: e.message };
  }
}
