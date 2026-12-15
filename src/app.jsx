import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  GraduationCap,
  BriefcaseBusiness,
  School,
  ArrowRight,
  Languages,
  Mic,
  Volume2,
  ScanLine,
  Upload,
  ShieldCheck,
  CheckCircle2,
  Send,
  AudioLines,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import "./style.css";
const modes = ["scholarship", "admission", "job"];
const icons = [GraduationCap, School, BriefcaseBusiness];
const fields = {
  name: [
    "Full name",
    "पूर्ण नाव",
    "Use your name as printed on the document.",
    "कागदपत्रावर जसे आहे तसे नाव लिहा.",
  ],
  email: [
    "Email address",
    "ईमेल",
    "Enter a practice address such as asha@example.org.",
    "asha@example.org असा सरावासाठी ईमेल लिहा.",
  ],
  city: [
    "City",
    "शहर",
    "Enter the name of your current city.",
    "तुमच्या सध्याच्या शहराचे नाव लिहा.",
  ],
  course: [
    "Course",
    "अभ्यासक्रम",
    "Enter the degree or programme you are studying.",
    "तुमच्या अभ्यासक्रमाचे नाव लिहा.",
  ],
  income: [
    "Annual family income (₹)",
    "वार्षिक कौटुंबिक उत्पन्न (₹)",
    "Enter the yearly amount in whole rupees, without commas.",
    "वर्षाचे उत्पन्न पूर्ण रुपयांत लिहा. स्वल्पविराम वापरू नका.",
  ],
  score: [
    "Previous marks (%)",
    "मागील परीक्षेतील टक्केवारी",
    "Use a percentage from 0 to 100.",
    "० ते १०० मधील टक्केवारी लिहा.",
  ],
  skill: [
    "Key skills",
    "मुख्य कौशल्ये",
    "List skills such as Java or React.",
    "Java किंवा React सारखी कौशल्ये लिहा.",
  ],
};
async function api(path, data, image = false) {
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: {
      "Content-Type": image ? "application/octet-stream" : "application/json",
      "X-Practice": "1",
    },
    body: image ? data : JSON.stringify(data),
  });
  if (!r.ok) throw Error();
  return r.status === 204 ? null : r.json();
}
function App() {
  const [mr, lang] = useState(Number(localStorage.lang === "mr"));
  const [mode, setMode] = useState(0),
    [values, set] = useState({}),
    [preview, show] = useState(null),
    [status, msg] = useState(""),
    [busy, wait] = useState(false);
  const [step, go] = useState(0),
    [query, ask] = useState(""),
    [answer, say] = useState(""),
    [suggest, offer] = useState(null),
    [listening, listen] = useState(false);
  const t = (a, b) => (mr ? b : a);
  const names = t(
    ["Scholarship", "College admission", "Job application"],
    ["शिष्यवृत्ती", "महाविद्यालयीन प्रवेश", "नोकरीचा अर्ज"],
  );
  const keys = [
    "name",
    "email",
    "city",
    "course",
    ["income", "score", "skill"][mode],
  ];
  const guide = keys
    .map((k) => fields[k].join(" "))
    .concat(
      "documents required proof upload scan कागदपत्रे कोणती लागतील",
      "submit finish send application अर्ज पाठवायचा जमा",
      "privacy data save सुरक्षित माहिती",
    );
  const answers = keys
    .map((k) => fields[k][2 + mr])
    .concat(
      t(
        "Try the sample image or type the five fields. No proof is required for practice.",
        "नमुना वापरा किंवा पाच रकाने भरा. सरावासाठी पुरावा लागत नाही.",
      ),
      t(
        "Review all five entries, then finish the demo. Nothing goes to a real portal.",
        "पाचही नोंदी तपासून सराव पूर्ण करा. अर्ज कुठेही पाठवला जाणार नाही.",
      ),
      t(
        "Form values stay in memory. Use fictional details only.",
        "फॉर्मची माहिती तात्पुरती राहते. फक्त काल्पनिक माहिती वापरा.",
      ),
    );
  const done = keys.filter((k) => values[k]?.trim()).length;
  const intro = t(
    "Select a field for help, or ask me about this practice form.",
    "मदतीसाठी रकाना निवडा किंवा या अर्जाबद्दल विचारा.",
  );
  useEffect(() => {
    document.documentElement.lang = mr ? "mr" : "en";
    localStorage.lang = mr ? "mr" : "en";
    say("");
    offer(null);
    msg("");
    window.speechSynthesis?.cancel();
  }, [mr, mode]);
  function change(i) {
    if (i !== mode) {
      setMode(i);
      go(0);
      show(null);
      set({});
      ask("");
    }
  }
  function read() {
    if (!window.speechSynthesis)
      return say(t("Audio unavailable.", "आवाज उपलब्ध नाही."));
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(answer || intro);
    u.lang = t("en-IN", "mr-IN");
    u.onerror = () =>
      say(
        t(
          "Voice unavailable. Try a different browser.",
          "आवाज उपलब्ध नाही. दुसरा ब्राउझर वापरा.",
        ),
      );
    speechSynthesis.speak(u);
  }
  async function help(q) {
    if (!q.trim() || busy) return;
    wait(true);
    offer(null);
    try {
      let r = await api("guide", {
        text: q,
        guide,
        answers,
        language: t("English", "Marathi"),
      });
      let i = modes.indexOf(r.intent);
      if (i >= 0 && i !== mode) {
        offer(i);
        say(
          t(
            "Switch practice form? This clears the current entries.",
            "अर्ज बदलायचा आहे का? सध्याची माहिती मिटेल.",
          ),
        );
      } else
        say(
          (r.generated
            ? t("AI suggestion • ", "AI सूचना • ") +
              r.generated +
              " — " +
              answers[r.passage]
            : answers[r.passage]) ||
            (i === mode
              ? intro
              : t(
                  "Try asking about a field, documents or submission.",
                  "एखादा रकाना, कागदपत्रे किंवा अर्ज पाठवण्याबद्दल विचारा.",
                )),
        );
    } catch {
      say(
        t(
          "Guide offline. Select a field for help.",
          "मार्गदर्शक बंद आहे. रकाना निवडा.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  function mic() {
    let Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech)
      return say(
        t(
          "Voice input unavailable. Type below.",
          "आवाज उपलब्ध नाही. खाली लिहा.",
        ),
      );
    let s = new Speech();
    s.lang = t("en-IN", "mr-IN");
    s.onresult = (e) => {
      let q = e.results[0][0].transcript;
      ask(q);
      help(q);
    };
    s.onend = () => listen(false);
    s.onerror = () =>
      say(
        t(
          "Could not hear you. Type your question.",
          "आवाज ऐकू आला नाही. प्रश्न लिहा.",
        ),
      );
    s.start();
    listen(true);
  }
  async function scan(file) {
    wait(true);
    msg("");
    try {
      let data = file || (await (await fetch("/sample.png")).blob());
      if (data.size > 4194304) throw Error();
      let result = await api("scan", data, true);
      let matched = Object.fromEntries(
        keys.filter((k) => result[k]).map((k) => [k, result[k]]),
      );
      if (!Object.keys(matched).length) throw Error();
      show(matched);
    } catch {
      msg(
        t(
          "Cannot read image. Use a labelled PNG/JPG under 4 MB, check OCR setup or type manually.",
          "फोटो वाचता आला नाही. ४ MB पेक्षा लहान PNG/JPG वापरा किंवा माहिती लिहा.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <b className="brand">
            <i>
              <AudioLines />
            </i>
            BharatAccess <em>AI</em>
          </b>
          <button disabled={busy || listening} onClick={() => lang(1 - mr)}>
            <Languages size={18} />
            {t("मराठी", "English")}
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="eyebrow">
          <span /> {t("PRACTICE STUDIO", "सराव केंद्र")}
        </div>
        <h1>{t("Let’s fill a form together.", "चला, एकत्र अर्ज भरूया.")}</h1>
        <p>
          {t(
            "Try a sample document or enter fictional details. No applications are sent.",
            "नमुना वापरा किंवा काल्पनिक माहिती लिहा. अर्ज कुठेही पाठवला जाणार नाही.",
          )}
        </p>
        <nav>
          {names.map((n, i) => {
            let I = icons[i];
            return (
              <button
                key={n}
                disabled={busy || listening}
                aria-pressed={mode === i}
                onClick={() => {
                  if (
                    i === mode ||
                    !done ||
                    step === 2 ||
                    confirm(
                      t(
                        "Clear current entries and switch?",
                        "माहिती मिटवून अर्ज बदलायचा?",
                      ),
                    )
                  )
                    change(i);
                }}
              >
                <I size={20} />
                {n}
              </button>
            );
          })}
        </nav>
        <div className="layout">
          <section>
            <div className="row">
              <h2>
                {step === 0
                  ? names[mode]
                  : step === 1
                    ? t("Check your details", "माहिती तपासा")
                    : t("Practice complete", "सराव पूर्ण")}
              </h2>
              <small>{done} / 5</small>
            </div>
            <progress value={done} max="5" />
            {step === 0 ? (
              <>
                <div className="scan">
                  <ScanLine size={29} />
                  <div>
                    <strong>{t("Read a document", "कागदपत्र वाचा")}</strong>
                    <small>
                      {t("PNG or JPG · Up to 4 MB", "PNG किंवा JPG · ४ MB पर्यंत")}
                    </small>
                  </div>
                  <button disabled={busy} onClick={() => scan()}>
                    {t("Try sample", "नमुना वापरा")}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => document.querySelector("#file").click()}
                  >
                    <Upload size={16} />
                    {t("Upload", "फोटो निवडा")}
                  </button>
                  <input
                    hidden
                    id="file"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => {
                      let f = e.target.files[0];
                      if (f) scan(f);
                      e.target.value = "";
                    }}
                  />
                </div>
                <div role="status">
                  {busy ? t("Working…", "प्रक्रिया सुरू…") : status}
                </div>
                <form
                  autoComplete="off"
                  onSubmit={(e) => {
                    e.preventDefault();
                    go(1);
                    say(answers[6]);
                  }}
                >
                  <div className="grid">
                    {keys.map((k) => (
                      <label key={k}>
                        {fields[k][mr]}
                        <input
                          required
                          data-guide={fields[k][mr]}
                          id={k}
                          maxLength={100}
                          type={
                            k === "email"
                              ? "email"
                              : ["income", "score"].includes(k)
                                ? "number"
                                : "text"
                          }
                          min="0"
                          max={k === "score" ? 100 : undefined}
                          step={k === "score" ? "0.01" : 1}
                          pattern={k === "email" ? undefined : ".*\\S.*"}
                          value={values[k] || ""}
                          onFocus={() => {
                            offer(null);
                            say(answers[keys.indexOf(k)]);
                          }}
                          onChange={(e) =>
                            set({ ...values, [k]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <div className="row footer">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        set({});
                        msg("");
                        say("");
                      }}
                    >
                      <RotateCcw size={16} />
                      {t("Clear", "मिटवा")}
                    </button>
                    <button disabled={busy} className="primary">
                      {t("Review form", "अर्ज तपासा")}
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </form>
              </>
            ) : step === 1 ? (
              <>
                <dl>
                  {keys.map((k) => (
                    <div key={k}>
                      <dt>{fields[k][mr]}</dt>
                      <dd>{values[k]}</dd>
                    </div>
                  ))}
                </dl>
                <div className="row">
                  <button onClick={() => go(0)}>{t("Edit", "बदला")}</button>
                  <button
                    className="primary"
                    onClick={() => {
                      go(2);
                      api("completed", { id: modes[mode] }).catch(() => {});
                      say("");
                    }}
                  >
                    {t("Finish demo", "सराव पूर्ण करा")}
                    <CheckCircle2 size={18} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <CheckCircle2 size={50} color="teal" />
                <p>{answers[6]}</p>
                <button
                  onClick={() => {
                    set({});
                    go(0);
                    msg("");
                  }}
                >
                  {t("Start again", "पुन्हा सुरू करा")}
                </button>
              </>
            )}
          </section>
          <aside>
            <section className="guide">
              <div className="row">
                <h2>
                  <AudioLines />
                  {t("Voice guide", "आवाज मार्गदर्शक")}
                </h2>
                <button onClick={read} aria-label={t("Listen", "ऐका")}>
                  <Volume2 size={20} />
                </button>
              </div>
              <div className="wave">
                {Array.from({ length: 41 }, (_, i) => (
                  <i
                    key={i}
                    style={{
                      height:
                        6 +
                        Math.abs(Math.cos(i * 0.45)) *
                          Math.sin((Math.PI * i) / 41) *
                          54,
                    }}
                  />
                ))}
              </div>
              <div aria-live="polite">
                {listening ? t("Listening…", "ऐकत आहे…") : answer || intro}
              </div>
              {suggest !== null && (
                <button disabled={busy} onClick={() => change(suggest)}>
                  {names[suggest]}
                  <ChevronRight />
                </button>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  help(query);
                }}
              >
                <input
                  aria-label={t("Question", "प्रश्न")}
                  placeholder={t("Ask a question…", "प्रश्न विचारा…")}
                  maxLength={300}
                  value={query}
                  onChange={(e) => ask(e.target.value)}
                />
                <button
                  disabled={busy || listening}
                  aria-label={t("Send", "पाठवा")}
                >
                  <Send size={18} />
                </button>
              </form>
              <button
                className="voice"
                disabled={busy || listening}
                onClick={mic}
              >
                <Mic size={18} />
                {t("Speak to guide", "बोलून विचारा")}
              </button>
              <small>
                {t(
                  "Your browser may process voice online. Avoid speaking private details.",
                  "ब्राउझर आवाज ऑनलाइन प्रक्रिया करू शकतो. वैयक्तिक माहिती बोलू नका.",
                )}
              </small>
            </section>
            <div className="privacy">
              <ShieldCheck />
              <div>
                <strong>{t("You stay in control", "नियंत्रण तुमच्या हाती")}</strong>
                <small>
                  {t(
                    "Check each suggestion before filling. Images are processed on the server and never saved by the app.",
                    "माहिती भरायच्या आधी तपासा. सर्व्हरवर फोटो वाचला जातो पण जतन होत नाही.",
                  )}
                </small>
              </div>
            </div>
          </aside>
        </div>
        {preview && (
          <dialog
            ref={(el) => {
              if (el && !el.open) el.showModal();
            }}
            onCancel={() => show(null)}
          >
            <h2>{t("Check scanned details", "वाचलेली माहिती तपासा")}</h2>
            <p>
              {t(
                "Applying replaces the listed fields. Correct any mistakes first.",
                "खालील रकाने बदलले जातील. आधी चुका दुरुस्त करा.",
              )}
            </p>
            {Object.keys(preview).map((k) => (
              <label key={k}>
                {fields[k][mr]}
                <input
                  value={preview[k]}
                  onChange={(e) => show({ ...preview, [k]: e.target.value })}
                />
              </label>
            ))}
            <div className="row">
              <button onClick={() => show(null)}>
                {t("Cancel", "रद्द करा")}
              </button>
              <button
                className="primary"
                onClick={() => {
                  set({ ...values, ...preview });
                  show(null);
                }}
              >
                {t("Apply details", "माहिती भरा")}
              </button>
            </div>
          </dialog>
        )}
      </main>
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
