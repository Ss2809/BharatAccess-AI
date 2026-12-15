// This function runs in the isolated extension world of the selected tab.
// Only fixed prompts are spoken. Applicant values never leave the form.
function guide(action) {
  if (
    !["http://localhost:3000", "http://127.0.0.1:3000"].includes(
      location.origin,
    )
  )
    return null;
  const prompts = {
    name: "इथे तुमचे पूर्ण नाव टाका.",
    email: "इथे तुमचा ईमेल पत्ता टाका.",
    city: "इथे तुमच्या शहराचे नाव टाका.",
    course: "इथे तुमच्या अभ्यासक्रमाचे नाव टाका.",
    income: "इथे तुमच्या कुटुंबाचे वार्षिक उत्पन्न रुपयांत टाका.",
    score: "इथे मागील परीक्षेतील तुमची टक्केवारी टाका.",
    skill: "इथे तुमची मुख्य कौशल्ये लिहा.",
  };
  const state = (globalThis.bharatGuide ??= { enabled: false });
  const synth = window.speechSynthesis;
  function stop() {
    if (state.speech) {
      state.speech.onerror = null;
      state.speech = null;
      synth?.cancel();
    }
    document.getElementById("bharat-voice-error")?.remove();
  }
  function warn() {
    const note = document.createElement("div");
    note.id = "bharat-voice-error";
    note.setAttribute("role", "status");
    note.style.cssText =
      "position:fixed;bottom:12px;left:12px;right:12px;z-index:9999;background:#123942;color:white;padding:12px;text-align:center";
    note.textContent =
      state.message + " मराठी आवाज उपलब्ध नाही. Chrome मधील आवाजाची सेटिंग तपासा.";
    document.body.append(note);
    setTimeout(() => note.remove(), 6000);
  }
  function speak() {
    stop();
    if (!synth || !window.SpeechSynthesisUtterance) return warn();
    const u = new SpeechSynthesisUtterance(state.message);
    u.lang = "mr-IN";
    const voice = synth.getVoices().find((v) => /^mr([-_]|$)/i.test(v.lang));
    if (voice) u.voice = voice;
    u.rate = 0.9;
    state.speech = u;
    u.onerror = () => {
      if (state.speech === u) warn();
    };
    u.onend = () => {
      if (state.speech === u) state.speech = null;
    };
    synth.speak(u);
  }
  const selector = "input[data-guide]";
  const describe = (el) => prompts[el.id] || "इथे आवश्यक माहिती भरा.";
  if (!state.listener) {
    state.listener = (e) => {
      if (!e.target.matches?.(selector)) return;
      state.message = describe(e.target);
      if (state.enabled) speak();
    };
    document.addEventListener("focusin", state.listener);
  }
  const fields = [...document.querySelectorAll(selector)];
  const active = fields.find((f) => f === document.activeElement);
  const next = fields.find((el) => !el.validity.valid);
  const field = action === "next" ? next : active || next;
  state.message = field
    ? describe(field)
    : fields.length
      ? "सर्व रकाने भरले आहेत. आता अर्ज तपासा."
      : "सरावाचा अर्ज उघडा.";
  if (action === "off") {
    state.enabled = false;
    stop();
  }
  if (action === "on") state.enabled = true;
  if (action === "next" && field) {
    field.focus();
    field.scrollIntoView({ block: "center" });
  }
  // A newly focused field is already announced by the focus listener.
  if (
    action === "repeat" ||
    action === "on" ||
    (action === "next" && state.enabled && (!field || active === field))
  )
    speak();
  return { enabled: state.enabled, message: state.message };
}

const toggle = document.querySelector("#voice");
async function run(action) {
  const message = document.querySelector("#message");
  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (
      !["http://localhost:3000", "http://127.0.0.1:3000"].includes(
        new URL(tab.url).origin,
      )
    )
      throw Error();
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: guide,
      args: [action],
    });
    toggle.checked = result.enabled;
    message.textContent = result.message;
  } catch {
    toggle.checked = false;
    message.textContent = "प्रथम http://localhost:3000 वर सराव अर्ज उघडा.";
  }
}
document.querySelector("#next").onclick = () => run("next");
document.querySelector("#repeat").onclick = () => run("repeat");
toggle.onchange = () => run(toggle.checked ? "on" : "off");
run("status");
