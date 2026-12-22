(() => {
  if (globalThis.baMounted) return;
  globalThis.baMounted = true;
  const { langs, text, audio } = BA;
  let lang = "mr",
    running = false,
    current,
    token = 0,
    control,
    observer;
  const player = new Audio();
  const tr = (k) => text[k][langs.indexOf(lang)];
  const selector = 'input,textarea,select,[role="textbox"]';
  const patterns = [
    ["email", /e.?mail|ई.?मेल/],
    ["phone", /mobile|phone|telephone|मोबाइल|मोबाईल|फोन/],
    ["dob", /birth|bday|\bdob\b|जन्म/],
    ["postal", /postal|zip.?code|pin.?code|पिन.?कोड/],
    ["city", /city|town|address level2|शहर/],
    ["address", /address|पत्ता|पता/],
    ["first", /first.?name|given.?name|पहिले नाव|पहला नाम/],
    ["last", /last.?name|surname|family.?name|आडनाव|उपनाम/],
    [
      "name",
      /full.?name|applicant.?name|student.?name|^name\s*[:*]?$|पूर्ण नाव|पूरा नाम|^नाव$|^नाम$/,
    ],
    ["income", /annual.?income|family.?income|वार्षिक उत्पन्न|सालाना आय/],
    ["score", /percentage|टक्केवारी|प्रतिशत/],
    ["course", /course|degree|अभ्यासक्रम|कोर्स/],
    ["skill", /skills?|कौशल्य|कौशल/],
  ];
  function key(el) {
    if (
      !el?.matches?.(selector) ||
      el.disabled ||
      el.matches(":disabled") ||
      getComputedStyle(el).visibility !== "visible" ||
      el.readOnly ||
      !el.getClientRects().length ||
      el.closest('[hidden],[inert],[aria-hidden="true"]')
    )
      return;
    if (
      el.tagName === "INPUT" &&
      !["text", "email", "tel", "date", "number"].includes(el.type)
    )
      return;
    const info = [
      el.autocomplete,
      el.getAttribute("aria-label"),
      el.placeholder,
      ...Array.from(el.labels || [], (l) => l.textContent),
      ...(el.getAttribute("aria-labelledby") || "")
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent),
      el.name,
      el.id,
    ]
      .filter(Boolean)
      .map((s) => s.toLowerCase().replace(/[_-]/g, " ").trim());
    if (
      /bank|ifsc|upi|pan number|tax id|national id|पासपोर्ट|पैन|बँक|बैंक|guardian|father|mother|spouse|emergency|parent|वडील|आईचे|पिता|माता|cc |password|passcode|otp|one time|verification|captcha|card|cvv|aadhaar|aadhar|account|security|secret|passport|username|पासवर्ड|ओटीपी|आधार|खाता|खाते|\bpin\b(?! code)/.test(
        info.join(" "),
      )
    )
      return;
    if (
      el.hasAttribute("data-guide") &&
      ["name", "email", "city", "course", "income", "skill", "score"].includes(
        el.id,
      )
    )
      return el.id;
    if (el.type === "date" && !info.some((s) => /birth|bday|dob|जन्म/.test(s)))
      return;
    if (info.some((s) => /postal|pin.?code|zip.?code|पिन.?कोड/.test(s)))
      return "postal";
    if (el.type === "email") return "email";
    if (el.type === "tel") return "phone";
    for (const s of info) {
      const match = patterns.find(([, re]) => re.test(s));
      if (match) return match[0];
    }
    for (const label of info) {
      const inferred = BA.classify(label);
      if (inferred) return inferred;
    }
  }
  globalThis.baFormKey = key;
  function halt() {
    token++;
    player.pause();
    control?.remove();
    control = null;
  }
  function stop() {
    running = false;
    observer?.disconnect();
    halt();
  }
  function play(k) {
    halt();
    current = k;
    const id = token;
    const el = document.createElement("button");
    control = el;
    el.type = "button";
    el.id = "bharat-stop";
    el.lang = lang;
    el.style.cssText =
      "all:initial;position:fixed;bottom:18px;right:18px;z-index:2147483647;background:#992a33;color:white;padding:14px;border-radius:10px;font:600 16px system-ui;cursor:pointer;";
    el.textContent = "■ " + tr("stop");
    el.onclick = () => {
      stop();
      chrome.storage.local.set({ paused: true });
    };
    document.body.append(el);
    player.src = audio[lang][k];
    player.onended = () => el.remove();
    player.play().catch(() => {
      if (id !== token) return;
      el.textContent = "▶ " + tr("start");
      el.onclick = () => play(k);
    });
  }
  const fields = () =>
    Array.from(document.querySelectorAll(selector)).filter(key);
  function focused(e) {
    if (!running) return;
    const k = key(e.target);
    if (k) {
      observer?.disconnect();
      play(k);
    } else if (e.target !== control && e.target.matches?.(selector)) halt();
  }
  document.addEventListener("focusin", focused);
  function begin(auto) {
    running = true;
    const k = key(document.activeElement);
    const first = fields()[0];
    if (k || first) {
      play(k || (auto ? "form" : key(first)));
      return;
    }
    current = "empty";
    if (!auto) play("empty");
    observer?.disconnect();
    let scheduled = false;
    observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        if (running && fields().length) {
          observer.disconnect();
          play("form");
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer?.disconnect(), 30000);
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.lang) {
      lang = changes.lang.newValue;
      halt();
    }
    if (changes.paused?.newValue) stop();
  });
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.type !== "ba") return;
    lang = msg.lang;
    if (msg.action === "stop") stop();
    if (msg.action === "start") {
      stop();
      begin(false);
    }
    if (msg.action === "repeat")
      play(
        key(document.activeElement) || current || key(fields()[0]) || "empty",
      );
    if (msg.action === "next") {
      const list = fields();
      const field =
        list.find((el) => el.validity && !el.validity.valid) ||
        list[list.indexOf(document.activeElement) + 1];
      if (field) {
        const wasActive = document.activeElement === field;
        field.focus();
        field.scrollIntoView({ block: "center" });
        current = key(field);
        if (wasActive && running) play(current);
      } else {
        current = list.length ? "done" : "empty";
        if (running) play(current);
      }
    }
    reply({ running, current });
  });
  globalThis.baAuto = async () => {
    const prefs = await chrome.storage.local.get(["lang", "paused"]);
    if (!prefs.paused && langs.includes(prefs.lang) && !running) {
      lang = prefs.lang;
      begin(true);
    }
  };
})();
