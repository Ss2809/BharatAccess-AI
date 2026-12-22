// Runs only after the user opens Copilot. Never pass existing field values to the assistant.
(() => {
  if (globalThis.baBridge) return;
  globalThis.baBridge = true;
  const key = globalThis.baFormKey;
  const ids = new WeakMap(),
    guards = new WeakMap();
  let next = 1,
    session;
  const id = (el) => {
    if (!ids.has(el)) ids.set(el, String(next++));
    return ids.get(el);
  };
  const group = (el) => el.form || document;
  const detect = (el) => {
    if (
      !el.isConnected ||
      !el.matches("input,textarea,select") ||
      el.multiple ||
      el.closest("[inert],[hidden]")
    )
      return;
    const style = getComputedStyle(el),
      box = el.getBoundingClientRect();
    if (
      style.opacity === "0" ||
      box.width < 5 ||
      box.height < 5 ||
      box.right < 0
    )
      return;
    if (el.form?.querySelector("input[type=password]")) return;
    const k = key(el);
    if (!Object.hasOwn(BAForms.titles, k)) return;
    return k;
  };
  const list = () =>
    [...document.querySelectorAll("input,textarea,select")].filter(detect);
  const issue = (el) =>
    !el.validity.valid
      ? "invalid"
      : el.value && el.tagName !== "SELECT"
        ? BAForms.issue(detect(el), BAForms.clean(detect(el), el.value))
        : "";
  const snapshot = () =>
    list().map((el) => ({
      id: id(el),
      group: id(group(el)),
      k: detect(el),
      filled: !!el.value,
      required: el.required,
      bad: issue(el),
      focused: document.activeElement === el,
    }));
  const block = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  // Guard native events, including pressing Enter. No automatic submit or click.
  window.addEventListener(
    "submit",
    (e) => {
      const form = e.target,
        lang =
          guards.get(form) ||
          (session?.lang && list().some((el) => el.form === form)
            ? session.lang
            : null);
      if (!lang) return;
      const invalid = list().find((el) => el.form === form && issue(el));
      if (invalid) {
        block(e);
        invalid.focus();
        invalid.reportValidity();
        window.alert(
          {
            mr: "कृपया अर्जातील चुकीची माहिती दुरुस्त करा.",
            hi: "कृपया गलत जानकारी ठीक करें।",
            en: "Please correct the highlighted field first.",
          }[lang],
        );
        return;
      }
      const dest = e.submitter?.hasAttribute("formaction")
        ? e.submitter.formAction
        : form.action;
      let origin;
      try {
        origin = new URL(dest, location.href).origin;
      } catch {
        block(e);
        return;
      }
      const message = {
        mr: "माहिती तपासली का? हा अर्ज पाठवायचा आहे का?",
        hi: "विवरण जाँच लिए? फ़ॉर्म भेजें?",
        en: "Have you checked your answers? Submit this form?",
      }[lang];
      if (!window.confirm(message + "\n" + origin)) block(e);
    },
    true,
  );
  function prepare(el, k, input) {
    const value = BAForms.clean(k, input);
    const error = BAForms.issue(k, value);
    if (error) return { error };
    if (el.tagName === "SELECT") {
      const matches = [...el.options].filter(
        (o) =>
          !o.matches(":disabled") &&
          o.value &&
          [o.label, o.value].some(
            (s) => s.trim().toLowerCase() === value.toLowerCase(),
          ),
      );
      return matches.length === 1
        ? { value: matches[0].value }
        : { error: "invalid" };
    }
    const copy = el.cloneNode(false);
    copy.value = value;
    if (
      copy.value !== value ||
      !copy.validity.valid ||
      (el.maxLength >= 0 && value.length > el.maxLength) ||
      value.length < el.minLength
    )
      return { error: "invalid" };
    return { value };
  }
  function write(el, value) {
    const proto =
      el.tagName === "INPUT"
        ? HTMLInputElement.prototype
        : el.tagName === "SELECT"
          ? HTMLSelectElement.prototype
          : HTMLTextAreaElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }
  function fill(msg, lang) {
    const rendered = list(),
      batch = [];
    for (const a of msg.items) {
      const el = rendered.find((e) => id(e) === a.id);
      if (
        !el ||
        detect(el) !== a.k ||
        id(group(el)) !== msg.group ||
        el.value ||
        batch.some((x) => x.el === el)
      )
        return { error: "changed" };
      const result = prepare(el, a.k, a.value);
      if (result.error) return result;
      batch.push({ el, k: a.k, value: result.value });
    }
    let applied = 0;
    for (const { el, k, value } of batch) {
      // A site's change handler may replace the next control or fill it itself.
      if (
        !session ||
        session.url !== location.href ||
        detect(el) !== k ||
        id(group(el)) !== msg.group ||
        el.value
      )
        return { error: "changed", applied };
      if (el.form) guards.set(el.form, lang);
      write(el, value);
      if (!el.isConnected || el.value !== value || !el.validity.valid)
        return { error: "changed", applied };
      applied++;
    }
    return { applied };
  }
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== "ba-copilot" || port.sender?.id !== chrome.runtime.id)
      return;
    session?.port.disconnect();
    const active = { url: location.href, port };
    session = active;
    const update = () => {
      if (session !== active) return;
      if (active.url !== location.href) {
        port.disconnect();
        dispose();
        return;
      }
      const fields = snapshot(),
        signature = JSON.stringify(fields);
      if (active.signature !== signature) {
        active.signature = signature;
        port.postMessage({ fields, origin: location.origin });
      }
    };
    let timer;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(update, 120);
    };
    const watch = new MutationObserver(schedule);
    watch.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "disabled",
        "readonly",
        "type",
        "name",
        "hidden",
        "required",
        "autocomplete",
        "aria-label",
        "class",
        "style",
      ],
    });
    const events = ["input", "change", "focusin", "popstate", "hashchange"];
    for (const event of events) window.addEventListener(event, schedule, true);
    function dispose() {
      watch.disconnect();
      clearTimeout(timer);
      for (const event of events)
        window.removeEventListener(event, schedule, true);
      if (session === active) session = null;
    }
    port.onDisconnect.addListener(dispose);
    port.onMessage.addListener((msg) => {
      if (session !== active || location.href !== active.url) {
        port.disconnect();
        dispose();
        return;
      }
      if (BA.langs.includes(msg.lang)) active.lang = msg.lang;
      if (msg.action === "focus") {
        const el = list().find((el) => id(el) === msg.id);
        if (el) {
          el.focus({ preventScroll: true });
          el.scrollIntoView({ block: "center" });
        }
      }
      if (msg.action === "apply") {
        const result = fill(msg, BA.langs.includes(msg.lang) ? msg.lang : "mr");
        port.postMessage({ result });
      }
      active.signature = null;
      update();
    });
    update();
  });
})();
