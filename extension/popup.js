// This function runs in the isolated extension world of the selected tab.
// Only fixed prompts are spoken. Applicant values never leave the form.
function guide(action, clips) {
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
  const player = (state.audio ??= new Audio());
  function stop() {
    state.request = (state.request || 0) + 1;
    player.pause();
    state.stopButton?.remove();
    player.onended = null;
    document.getElementById("bharat-voice-error")?.remove();
  }
  function speak() {
    stop();
    const id = state.request;
    player.src = clips[state.key];
    const button = document.createElement("button");
    button.type = "button";
    button.id = "bharat-stop";
    button.textContent = "■ आवाज थांबवा";
    button.style.cssText =
      "position:fixed;bottom:16px;right:16px;z-index:9999;background:#992a33;color:white;padding:12px 18px;border-radius:12px;";
    button.onclick = () => {
      state.enabled = false;
      stop();
    };
    state.stopButton = button;
    document.body.append(button);
    player.onended = () => button.remove();
    player.play().catch((error) => {
      if (id !== state.request) return;
      button.remove();
      const btn = document.createElement("button");
      btn.id = "bharat-voice-error";
      btn.style.cssText =
        "position:fixed;bottom:16px;left:16px;z-index:9999;background:#123942;color:white;padding:14px;";
      btn.textContent =
        error.name === "NotAllowedError" ? "🔊 आवाज सुरू करा" : "आवाज पुन्हा तपासा";
      btn.onclick = speak;
      document.body.append(btn);
    });
  }
  const selector = "input[data-guide]";
  function select(el) {
    state.key =
      el && Object.hasOwn(prompts, el.id)
        ? el.id
        : document.querySelector(selector)
          ? "done"
          : "open";
    state.message =
      prompts[state.key] ||
      (state.key === "done"
        ? "सर्व रकाने भरले आहेत. आता अर्ज तपासा."
        : "सरावाचा अर्ज उघडा.");
  }
  if (!state.listener) {
    state.listener = (e) => {
      if (!e.target.matches?.(selector)) return;
      select(e.target);
      if (state.enabled) speak();
    };
    document.addEventListener("focusin", state.listener);
  }
  const fields = [...document.querySelectorAll(selector)];
  const active = fields.find((f) => f === document.activeElement);
  const next = fields.find((el) => !el.validity.valid);
  const field = action === "next" ? next : active || next;
  select(field);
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
      args: [action, marathiClips],
    });
    toggle.checked = result.enabled;
    message.textContent = action === "off" ? "आवाज बंद केला आहे." : result.message;
  } catch {
    toggle.checked = false;
    message.textContent = "प्रथम http://localhost:3000 वर सराव अर्ज उघडा.";
  }
}
document.querySelector("#next").onclick = () => run("next");
document.querySelector("#repeat").onclick = () => run("repeat");

run("status");

const testAudio = new Audio(marathiClips.name);
const stopButton = document.createElement("button");
stopButton.type = "button";
stopButton.id = "stop";
stopButton.textContent = "■ आवाज थांबवा · Stop";
stopButton.style.cssText = "background:#992a33;color:white";
document.querySelector("#repeat").after(stopButton);
function silence() {
  testAudio.pause();
  testAudio.currentTime = 0;
  toggle.checked = false;
  document.querySelector("#sound-status").textContent = "";
  run("off");
}
stopButton.onclick = silence;
toggle.onchange = () => (toggle.checked ? run("on") : silence());
document.querySelector("#test").onclick = async () => {
  const status = document.querySelector("#sound-status");
  testAudio.currentTime = 0;
  try {
    await testAudio.play();
    status.textContent =
      "आवाज ऐकू येत नसेल तर Chrome आणि Windows चा Volume Mixer तपासा.";
  } catch {
    if (testAudio.paused && testAudio.currentTime === 0 && !testAudio.error)
      return;
    status.textContent = "ऑडिओ सुरू झाला नाही. Extension Reload करा.";
  }
};
