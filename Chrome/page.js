async function page(a) {
  if (location.href !== a.expected) throw Error("Page changed. Read again.");
  if (a.action === "scroll") {
    scrollBy(0, Math.max(-5000, Math.min(5000, a.amount ?? 650)));
    return { y: scrollY };
  }
  const nodes = [
    ...document.querySelectorAll(
      "button,a[href],textarea,input,select,[role=button],[contenteditable=true],[tabindex],[role=tab],[role=option]",
    ),
  ];
  const visible = (e) =>
    e.getClientRects().length && getComputedStyle(e).visibility === "visible";
  const sensitive = (e) =>
    /password|one-time-code|cc-|cvc|cvv|otp|passcode|credit.card|card.number/i.test(
      [e.type, e.autocomplete, e.id, e.name, e.placeholder, e.ariaLabel].join(
        " ",
      ),
    );
  const label = (e) =>
    (
      e.ariaLabel ||
      e.labels?.[0]?.innerText ||
      e.placeholder ||
      e.innerText ||
      e.title ||
      e.name ||
      ""
    )
      .trim()
      .slice(0, 140);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const promptField = (node) =>
    a.isFlow &&
    (node.isContentEditable || node.localName === "textarea") &&
    (/what do you want to create|prompt/i.test(
      [
        node.ariaLabel,
        node.placeholder,
        node.getAttribute("aria-placeholder"),
        node.getAttribute("data-placeholder"),
      ].join(" "),
    ) ||
      (node.isContentEditable &&
        nodes.filter((n) => n.isContentEditable && visible(n)).length === 1 &&
        !!document.querySelector('button[aria-label="Start generation"]')));
  const startButton = (node) =>
    a.isFlow &&
    node.matches("button") &&
    /^start generation$/i.test(label(node));
  const value = (node) =>
    (node.isContentEditable ? node.innerText : node.value || "")
      .replace(/[\u200B\uFEFF]/g, "")
      .trim();
  if (a.action === "read") {
    const text = document.body.innerText,
      start = Math.max(0, a.offset || 0);
    const ordered = a.isFlow
      ? [
          ...nodes.filter((n) => promptField(n) || startButton(n)),
          ...nodes.filter((n) => !promptField(n) && !startButton(n)),
        ]
      : nodes;
    const items = ordered
      .filter((e) => visible(e) && !sensitive(e))
      .slice(0, 220);
    globalThis.__forme = items.map((e) => ({
      e,
      label: label(e),
      href: e.href,
    }));
    return {
      title: document.title,
      length: text.length,
      text: text.slice(start, start + 5500),
      controls: items.map((e, ref) => ({
        ref,
        kind: e.type || e.role || e.localName,
        label: promptField(e)
          ? "Flow prompt — type here, then read again and click Start generation"
          : label(e),
        disabled: e.disabled || e.getAttribute("aria-disabled") === "true",
        options: e.options
          ? [...e.options].slice(0, 25).map((o) => [o.text, o.value])
          : undefined,
      })),
    };
  }
  const item = globalThis.__forme?.[a.ref],
    e = item?.e;
  if (
    !e?.isConnected ||
    !visible(e) ||
    sensitive(e) ||
    e.disabled ||
    label(e) !== item.label ||
    e.href !== item.href
  )
    throw Error("Unavailable or changed control. Read again.");
  const typing = a.action === "type" && promptField(e);
  const sending = a.action === "click" && startButton(e);
  const focusing = a.action === "click" && promptField(e);
  if (a.preview)
    return {
      control: item.label,
      kind: e.localName,
      href: e.href,
      flowAction: typing || sending || focusing,
    };
  if (a.autoFlow && !(typing || sending || focusing))
    return { error: "Flow control changed. Read again." };
  if (focusing) {
    e.focus();
    return { performed: "focus", next: "Use type on this field." };
  }
  if (sending) {
    const draft = globalThis.__formeDraft;
    if (
      a.autoFlow &&
      (!draft ||
        draft.url !== location.href ||
        draft.session !== a.sessionId ||
        Date.now() - draft.time > 120000 ||
        !draft.field.isConnected ||
        value(draft.field) !== draft.text ||
        !draft.text)
    )
      return {
        error:
          "No fresh matching ForMe draft. Type the requested prompt first, then read and click Start generation.",
      };
    if (e.getAttribute("aria-disabled") === "true")
      return { error: "Generation disabled. Check Flow." };
    const field = draft?.field || nodes.find(promptField);
    const before = field && value(field);
    if (!before) return { error: "Empty prompt. Read Flow again." };
    if (
      globalThis.__formeSent?.text === before &&
      Date.now() - globalThis.__formeSent.time < 90000
    )
      return {
        error:
          "Duplicate blocked. Check Flow before requesting another generation.",
      };
    e.scrollIntoView({ block: "nearest" });
    const r = e.getBoundingClientRect(),
      clientX = r.left + r.width / 2,
      clientY = r.top + r.height / 2;
    if (!e.contains(document.elementFromPoint(clientX, clientY)))
      return { error: "Flow button obscured. Check for a dialog." };
    globalThis.__formeDraft = null;
    globalThis.__formeSent = { text: before, time: Date.now() };
    const initial = document.body.innerText;
    for (const type of [
      "pointerdown",
      "mousedown",
      "pointerup",
      "mouseup",
      "click",
    ]) {
      if (!e.isConnected || e.disabled) break;
      const EventClass =
        type.startsWith("pointer") || type === "click"
          ? PointerEvent
          : MouseEvent;
      e.dispatchEvent(
        new EventClass(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          view: window,
          clientX,
          clientY,
          button: 0,
          buttons: type.endsWith("down") ? 1 : 0,
          pointerType: "mouse",
          pointerId: 1,
          isPrimary: true,
          detail: 1,
        }),
      );
    }
    for (let n = 0; n < 16; n++) {
      await wait(250);
      const progress =
        /generating|queued|starting generation|rendering|\b\d{1,3}%/i;
      const now = document.body.innerText;
      if (progress.test(now) && !progress.test(initial))
        return {
          status:
            "Flow shows progress. Check the result later. Do not resubmit.",
        };
      if (field.isConnected && !value(field))
        return {
          status:
            "Flow cleared the prompt. Generation not confirmed. Read again, do not resubmit.",
        };
    }
    return {
      error:
        "No clear response from Flow. Check the project or error message. Do not retry automatically.",
    };
  }

  e.scrollIntoView({ block: "center" });
  if (a.action === "click") {
    if (e.type === "file") throw Error("Choose the file manually.");

    e.click();
  } else {
    if (typeof a.text !== "string" || e.readOnly)
      throw Error("Editable field and text required");
    e.focus();
    if (e.isContentEditable) {
      const range = document.createRange();
      range.selectNodeContents(e);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      if (!document.execCommand("insertText", false, a.text))
        throw Error("Use manual input");
    } else {
      if (
        a.action === "select"
          ? e.localName !== "select"
          : !e.matches(
              "textarea,input:is([type=text],[type=search],[type=email],[type=url],[type=number],[type=tel],:not([type]))",
            )
      )
        throw Error("Unsupported field");
      Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(e),
        "value",
      ).set.call(e, a.text);
      e.dispatchEvent(new Event("input", { bubbles: true }));
      e.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  if (typing) {
    await wait(350);
    if (!e.isConnected || !a.text.trim() || value(e) !== a.text.trim())
      return { error: "Flow did not retain the exact text. Read again." };
    globalThis.__formeDraft = {
      url: location.href,
      session: a.sessionId,
      time: Date.now(),
      field: e,
      text: value(e),
    };
    return {
      performed: "type",
      next: "If generation was requested, read again and click Start generation once.",
    };
  }
  return { performed: a.action, control: item.label };
}
