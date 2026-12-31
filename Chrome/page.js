function page(a) {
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
  if (a.action === "read") {
    const text = document.body.innerText,
      start = Math.max(0, a.offset || 0);
    const items = nodes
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
        label: label(e),
        disabled: e.disabled,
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
  if (a.preview)
    return { control: item.label, kind: e.localName, href: e.href };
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
  return { performed: a.action, control: item.label };
}
