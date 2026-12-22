// Extension-origin UI. Existing page values never cross this port.
const $ = (id) => document.getElementById(id);
const opts = new URLSearchParams(location.hash.slice(1));
const origin = opts.get("origin");
let lang = BA.langs.includes(opts.get("lang")) ? opts.get("lang") : "mr";
let fields = [],
  chosen = "",
  recognizer,
  working = false,
  closed = false,
  dialogMode,
  proposals = [],
  lastBad = "",
  consent = false,
  worker,
  scanId = 0,
  pending = false;
const player = new Audio();
const t = (...a) => a[BA.langs.indexOf(lang)];
const pick = (k) => t(...BAForms.titles[k]);
const tr = (k) => t(...BA.text[k]);
const errors = {
  invalid: [
    "साइटवरील अटी आणि उत्तर तपासा.",
    "साइट की शर्तें और जवाब जाँचें।",
    "Check the value against the site’s rules.",
  ],
  letters: [
    "नाव किंवा शहर अक्षरांत लिहा.",
    "नाम या शहर अक्षरों में लिखें।",
    "Use letters for names and cities.",
  ],
  mail: ["ईमेल पत्ता तपासा.", "ईमेल पता जाँचें।", "Check the email format."],
  mobile: [
    "भारतीय मोबाईल नंबरचे १० अंक तपासा.",
    "भारतीय मोबाइल नंबर के १० अंक जाँचें।",
    "Use a 10-digit Indian mobile number.",
  ],
  pin: [
    "सहा अंकी पिन कोड द्या.",
    "छह अंकों का पिन कोड दें।",
    "Enter a six-digit Indian PIN code.",
  ],
  marks: [
    "टक्केवारी ० ते १०० दरम्यान हवी.",
    "प्रतिशत ० से १०० तक होना चाहिए।",
    "Enter a percentage from 0 to 100.",
  ],
  date: [
    "जन्मतारीख तपासा. उदा. 2004-05-22",
    "जन्मतिथि जाँचें। जैसे 2004-05-22",
    "Check the birth date, e.g. 2004-05-22.",
  ],
  amount: [
    "उत्पन्न पूर्ण रुपयांत लिहा.",
    "आय पूरे रुपये में लिखें।",
    "Enter income in whole rupees.",
  ],
  changed: [
    "फॉर्म बदलला. कोणती उत्तरे भरली ते साइटवर तपासा.",
    "फ़ॉर्म बदल गया। वेबसाइट पर उत्तर जाँचें।",
    "Form changed. Check the site for any answers already applied.",
  ],
};
const active = () => fields.find((f) => f.id === chosen);
const here = () => fields.filter((f) => f.group === active()?.group);
const modal = $("confirm");
const msg = (s = "", bad = false) => {
  $("info").textContent = s;
  $("info").className = bad ? "error" : "";
};
const port = chrome.tabs.connect(Number(opts.get("id")), {
  name: "ba-copilot",
  documentId: opts.get("doc"),
});
function send(m) {
  if (!closed)
    try {
      port.postMessage(m);
    } catch {
      disconnect();
    }
}
function mute() {
  player.pause();
  window.speechSynthesis?.cancel();
  const r = recognizer;
  recognizer = null;
  if (r) r.abort();
  $("speak").setAttribute("aria-pressed", "false");
  $("speak").textContent = t("बोला", "बोलें", "Speak");
}
function read(k) {
  mute();
  if (!k) return;
  if (
    lang === "mr" &&
    BAForms.titles[k] &&
    window.speechSynthesis
      ?.getVoices()
      .some((v) => v.lang.startsWith("mr") && v.localService)
  )
    return say(question(k));
  player.src = BA.audio[lang][k];
  player.play().catch((e) => {
    if (e.name !== "AbortError") msg(tr("fail"), true);
  });
}
function say(text) {
  mute();
  const voice = window.speechSynthesis
    ?.getVoices()
    .find((v) => v.lang.startsWith(lang) && v.localService);
  if (!voice) return;
  const s = new SpeechSynthesisUtterance(text);
  s.voice = voice;
  s.lang = voice.lang;
  speechSynthesis.speak(s);
}
function disconnect() {
  if (closed) return;
  closed = true;
  scanId++;
  mute();
  worker?.terminate();
  fields = [];
  proposals = [];
  $("rows").replaceChildren();
  modal.close();
  $("answer").value = "";
  $("controls").hidden = true;
  $("speak").disabled = $("hear").disabled = true;
  $("progress").textContent = "";
  $("question").textContent = t("सत्र संपले", "सत्र समाप्त", "Session ended");
  msg(
    t(
      "त्या पानावरून पुन्हा सुरू करा.",
      "उस पेज से फिर शुरू करें।",
      "Reopen Copilot from the target page.",
    ),
  );
}
port.onDisconnect.addListener(disconnect);
window.addEventListener("pagehide", () => {
  disconnect();
  port.disconnect();
});
function labels() {
  document.documentElement.lang = lang;
  send({ action: "language", lang });
  $("language").value = lang;
  $("site").textContent = origin;
  const copy = {
    hear: tr("repeat"),
    fieldTitle: t("अर्जातील रकाने", "फ़ॉर्म फ़ील्ड", "Form fields"),
    back: t("मागे", "पीछे", "Previous"),
    forward: t("पुढे", "आगे", "Next"),
    typeLabel: t("किंवा उत्तर लिहा", "या उत्तर लिखें", "Or type your answer"),
    preview: t("तपासा", "जाँचें", "Preview"),
    scanLabel: t("कागदपत्रातून भरा", "दस्तावेज़ से भरें", "Fill from a document"),
    imageHelp: t(
      "PNG किंवा JPG · ४ MB पर्यंत. उदा. नाव: आशा पाटील",
      "PNG या JPG · ४ MB तक। जैसे पूरा नाम: आशा पाटिल",
      "PNG or JPG · up to 4 MB. Use lines like Full name: Asha Patil.",
    ),
    browse: t("फोटो निवडा", "फ़ोटो चुनें", "Choose image"),
    sample: t("नमुना वापरा", "नमूना आज़माएँ", "Try sample"),
    review: t("अर्ज तपासा", "फ़ॉर्म जाँचें", "Check form"),
    privacy: t(
      "स्कॅन या डिव्हाइसवर होतो. भरलेली उत्तरे वेबसाइटला लगेच दिसू शकतात.",
      "स्कैन इसी डिवाइस पर होता है। भरे हुए उत्तर साइट तुरंत देख सकती है।",
      "Scans stay on this device. The site may read answers as soon as they are filled.",
    ),
    exit: t("मदत बंद करा", "सहायता बंद करें", "Close assistant"),
    cancel: t("रद्द करा", "रद्द करें", "Cancel"),
  };
  for (const [id, s] of Object.entries(copy)) $(id).textContent = s;
  mute();
  render();
}
function question(k) {
  if (lang !== "mr") return tr(k);
  return (
    {
      name: "तुमचे पूर्ण नाव काय आहे?",
      first: "तुमचे पहिले नाव काय आहे?",
      last: "तुमचे आडनाव काय आहे?",
      city: "तुम्ही कोणत्या शहरात राहता?",
      income: "तुमच्या कुटुंबाचे वार्षिक उत्पन्न किती रुपये आहे?",
      course: "तुम्ही कोणता अभ्यासक्रम शिकत आहात?",
      score: "मागील परीक्षेत किती टक्के मिळाले?",
      email: "तुमचा ईमेल पत्ता काय आहे?",
      skill: "तुमची कौशल्ये कोणती आहेत?",
    }[k] || tr(k)
  );
}
function render() {
  if (closed) return;
  const current = active();
  $("field").replaceChildren();
  const groups = [...new Set(fields.map((f) => f.group))];
  fields.forEach((f, i) => {
    const prefix =
      groups.length > 1 ? "#" + (groups.indexOf(f.group) + 1) + " · " : "";
    $("field").add(
      new Option(
        prefix +
          (i + 1) +
          ". " +
          pick(f.k) +
          (f.required ? " *" : "") +
          (f.bad && f.filled ? " ⚠" : f.filled ? " ✓" : ""),
        f.id,
      ),
    );
  });
  $("field").value = chosen;
  $("progress").textContent =
    here().filter((f) => f.filled && !f.bad).length +
    " / " +
    here().length +
    " · " +
    t("पूर्ण", "पूरे", "complete");
  $("question").textContent = current ? question(current.k) : tr("empty");
  $("language").disabled = working || pending;
  for (const id of [
    "field",
    "forward",
    "back",
    "hear",
    "speak",
    "browse",
    "sample",
    "preview",
    "answer",
    "review",
  ])
    $(id).disabled = !current || working || pending;
  if (current?.filled) {
    for (const id of ["answer", "preview", "speak"]) $(id).disabled = true;
    $("question").textContent =
      pick(current.k) +
      " · " +
      (current.bad
        ? t(...errors[current.bad])
        : t(
            "भरले आहे. बदलासाठी वेबसाइटवर संपादित करा.",
            "भरा हुआ है। साइट पर बदलें।",
            "Already filled. Edit on the site.",
          ));
  }
  $("back").disabled ||= fields.indexOf(current) <= 0;
  $("forward").disabled ||= fields.indexOf(current) >= fields.length - 1;
}
function move(f, sound = true) {
  if (!f) return;
  mute();
  msg();
  chosen = f.id;
  $("answer").value = "";
  render();
  send({ action: "focus", id: chosen });
  if (sound && !f.filled) read(f.k);
  else if (f.filled && f.bad) say(t(...errors[f.bad]));
}
function step(n) {
  move(fields[fields.indexOf(active()) + n]);
}
function review() {
  mute();
  const bad = here().find((f) => f.bad || (f.required && !f.filled));
  if (bad) {
    move(bad, false);
    const text = pick(bad.k) + " · " + t(...errors[bad.bad || "invalid"]);
    msg(text, true);
    say(text);
    return;
  }
  read("done");
  msg(
    t(
      "साइटवर सर्व माहिती तपासा. पाठवायचे असल्यास स्वतः Submit दाबा.",
      "साइट पर सब जाँचें। भेजने के लिए स्वयं Submit दबाएँ।",
      "Review every field on the site. Only you can press its submit button.",
    ),
  );
}
let lastGroup;
port.onMessage.addListener((m) => {
  if (closed) return;
  if (m.result) {
    pending = false;
    $("apply").disabled = false;
    modal.close();
    clearPreview();
    if (m.result.error) {
      msg(t(...errors[m.result.error]), true);
      say(t(...errors[m.result.error]));
      render();
      return;
    }
    lastGroup = active()?.group;
    return;
  }
  if (m.origin !== origin) {
    disconnect();
    return;
  }
  const before = active();
  fields = m.fields;
  if (before && !active()) {
    $("answer").value = "";
    mute();
  }
  const focus = fields.find((f) => f.focused);
  if (
    !modal.open &&
    !working &&
    !pending &&
    !recognizer &&
    focus &&
    focus.id !== chosen
  ) {
    chosen = focus.id;
    $("answer").value = "";
  }
  if (!active())
    chosen = fields.find((f) => !f.filled)?.id || fields[0]?.id || "";
  render();
  if (lastGroup) {
    const group = lastGroup;
    lastGroup = null;
    const next = fields.find((f) => f.group === group && !f.filled);
    $("answer").value = "";
    if (next) move(next);
    else if (active()) review();
    return;
  }
  const bad = fields.find((f) => f.filled && f.bad);
  const signature = bad ? bad.id + bad.bad : "";
  if (signature !== lastBad && !modal.open && !working) {
    lastBad = signature;
    if (bad) {
      const text = pick(bad.k) + " · " + t(...errors[bad.bad]);
      msg(text, true);
      say(text);
    } else msg();
  }
  if (
    before?.id !== active()?.id &&
    active() &&
    !active().filled &&
    !working &&
    !modal.open &&
    !recognizer
  )
    read(active().k);
});
function clearPreview() {
  proposals = [];
  $("rows").replaceChildren();
  $("warning").textContent = "";
}
function preview(entries) {
  mute();
  clearPreview();
  dialogMode = "fill";
  if (!entries.length) {
    msg(
      t(
        "रिकाम्या रकान्यांशी स्पष्ट जुळणी मिळाली नाही.",
        "खाली फ़ील्ड से स्पष्ट मिलान नहीं मिला।",
        "No unambiguous matches for empty fields.",
      ),
      true,
    );
    return;
  }
  $("headline").textContent = t("उत्तर तपासा", "उत्तर जाँचें", "Review answers");
  $("detail").textContent =
    origin +
    " · " +
    t(
      "निवडलेली माहिती साइटवर लगेच दिसेल.",
      "चुनी जानकारी साइट को तुरंत दिखेगी।",
      "Selected details become visible to this site immediately.",
    );
  $("apply").textContent = t("साइटवर भरा", "साइट पर भरें", "Fill on site");
  for (const { f, value } of entries) {
    const row = document.createElement("div"),
      label = document.createElement("label"),
      box = document.createElement("input"),
      edit = document.createElement("input");
    box.type = "checkbox";
    box.checked = true;
    label.append(box, " " + pick(f.k));
    edit.setAttribute("aria-label", pick(f.k));
    edit.value = value;
    edit.maxLength = 160;
    edit.autocomplete = "off";
    row.append(label, edit);
    $("rows").append(row);
    proposals.push({ f, edit, box });
  }
  modal.showModal();
}
function apply() {
  if (dialogMode === "mic") {
    modal.close();
    consent = true;
    listen();
    return;
  }
  if (pending) return;
  const items = [];
  for (const { f, edit, box } of proposals) {
    if (!box.checked) continue;
    const value = BAForms.clean(f.k, edit.value),
      error = BAForms.issue(f.k, value);
    if (error) {
      $("warning").textContent = t(...errors[error]);
      say(t(...errors[error]));
      edit.focus();
      return;
    }
    items.push({ id: f.id, k: f.k, value });
  }
  if (!items.length) return;
  pending = true;
  $("apply").disabled = true;
  render();
  send({ action: "apply", lang, group: proposals[0].f.group, items });
}
function voice() {
  if (recognizer) {
    mute();
    msg();
    return;
  }
  if (consent) return listen();
  mute();
  clearPreview();
  dialogMode = "mic";
  $("headline").textContent = t(
    "आवाजाने उत्तर द्या",
    "बोलकर उत्तर दें",
    "Answer by voice",
  );
  $("detail").textContent = t(
    "ब्राउझर आवाज त्याच्या सेवा प्रदात्याला पाठवू शकतो. गुप्त माहिती बोलू नका. उत्तर द्या किंवा पुढे, मागे, पुन्हा, थांब म्हणा.",
    "ब्राउज़र आपकी आवाज़ सेवा प्रदाता को भेज सकता है। गुप्त जानकारी न बोलें। जवाब दें या आगे, पीछे, दोहराओ, रुको कहें।",
    "Your browser may send audio to its provider. Avoid secrets. Say an answer, next, previous, repeat or stop.",
  );
  $("apply").textContent = t("माइक सुरू करा", "माइक चालू करें", "Start microphone");
  modal.showModal();
}
function listen() {
  mute();
  const f = active();
  if (!f || f.filled) return;
  const fail = () => {
    mute();
    msg(
      t(
        "माइक आणि इंटरनेट तपासा किंवा उत्तर लिहा.",
        "माइक और इंटरनेट जाँचें या लिखें।",
        "Check microphone access and network, or type instead.",
      ),
      true,
    );
  };
  try {
    const r = new (
      window.SpeechRecognition || window.webkitSpeechRecognition
    )();
    recognizer = r;
    r.lang = lang + "-IN";
    r.continuous = false;
    r.interimResults = false;
    r.onerror = r.onend = () => {
      if (recognizer === r) fail();
    };
    r.onresult = (e) => {
      if (recognizer !== r) return;
      const s = e.results[0][0].transcript.trim();
      mute();
      msg();
      const cmd = s.toLowerCase().replace(/[.!।]$/, "");
      if (["पुढे", "आगे", "next"].includes(cmd)) return step(1);
      if (["मागे", "पीछे", "previous"].includes(cmd)) return step(-1);
      if (["पुन्हा", "दोहराओ", "repeat"].includes(cmd)) return read(f.k);
      if (["थांब", "रुको", "stop"].includes(cmd)) return;
      if (!s || s.length > 160) return fail();
      preview([{ f, value: BAForms.clean(f.k, s) }]);
    };
    r.start();
    $("speak").textContent = tr("stop");
    $("speak").setAttribute("aria-pressed", "true");
    msg(t("ऐकत आहे…", "सुन रहे हैं…", "Listening…"));
  } catch {
    fail();
  }
}
async function scan(file) {
  if (working || !active()) return;
  mute();
  working = true;
  render();
  const id = ++scanId,
    targets = here();
  msg(t("स्कॅन सुरू आहे…", "स्कैन जारी है…", "Scanning locally…"));
  let local, timer;
  try {
    const blob = file || (await (await fetch("vendor/sample.png")).blob());
    if (!["image/png", "image/jpeg"].includes(blob.type) || blob.size > 4194304)
      throw Error();
    const img = await createImageBitmap(blob),
      size = img.width * img.height;
    img.close();
    if (size > 1e7 || closed) throw Error();
    const path = (s) => chrome.runtime.getURL("vendor/" + s);
    const timeout = new Promise(
      (_, reject) => (timer = setTimeout(() => reject(Error()), 60000)),
    );
    const task = async () => {
      local = await Tesseract.createWorker(
        !file || lang === "en" ? "eng" : lang === "mr" ? "mar+eng" : "hin+eng",
        1,
        {
          workerPath: path("worker.min.js"),
          corePath: path("tesseract-core-lstm.wasm.js"),
          langPath: path("").slice(0, -1),
          workerBlobURL: false,
          cacheMethod: "none",
          errorHandler: () => {},
        },
      );
      if (id !== scanId || closed) {
        await local.terminate();
        return;
      }
      worker = local;
      await local.setParameters({ tessedit_pageseg_mode: "6" });
      return (await local.recognize(blob)).data.text;
    };
    const text = await Promise.race([task(), timeout]);
    if (id !== scanId || closed) return;
    const values = BAForms.extract(text);
    // A user can edit the page while OCR runs. Refresh occupancy, keeping the same controls.
    const fresh = fields.filter((f) => f.group === targets[0]?.group);
    msg();
    preview(
      fresh
        .filter(
          (f) =>
            !f.filled &&
            values.has(f.k) &&
            targets.some((x) => x.id === f.id && x.k === f.k) &&
            fresh.filter((x) => x.k === f.k).length === 1,
        )
        .map((f) => ({ f, value: values.get(f.k) })),
    );
  } catch {
    if (!closed)
      msg(
        t(
          "स्कॅन अयशस्वी. स्पष्ट PNG किंवा JPG वापरा.",
          "स्कैन नहीं हुआ। साफ़ PNG या JPG चुनें।",
          "Scan failed. Use a clear PNG or JPG and check the extension build.",
        ),
        true,
      );
  } finally {
    clearTimeout(timer);
    scanId++;
    local?.terminate();
    worker = null;
    working = false;
    render();
  }
}
$("language").onchange = (e) => {
  lang = e.target.value;
  msg();
  labels();
};
$("field").onchange = (e) => move(fields.find((f) => f.id === e.target.value));
$("back").onclick = () => step(-1);
$("forward").onclick = () => step(1);
$("hear").onclick = () => read(active()?.k);
$("manual").onsubmit = (e) => {
  e.preventDefault();
  if (active() && !active().filled)
    preview([{ f: active(), value: $("answer").value }]);
};
$("speak").onclick = voice;
$("apply").onclick = apply;
$("cancel").onclick = () => {
  if (!pending) {
    modal.close();
    clearPreview();
  }
};
modal.oncancel = (e) => {
  if (pending) e.preventDefault();
  else clearPreview();
};
$("browse").onclick = () => $("file").click();
$("file").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) scan(f);
};
$("sample").onclick = () => scan();
$("review").onclick = review;
$("exit").onclick = () => {
  disconnect();
  port.disconnect();
  window.close();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    mute();
    msg();
  }
});
labels();
chrome.storage?.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.paused?.newValue) {
    mute();
    msg(tr("muted"));
  }
});
