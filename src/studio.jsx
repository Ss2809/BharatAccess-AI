import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  ArrowRight,
  GraduationCap,
  School,
  BriefcaseBusiness,
  ScanLine,
  Mic,
  Volume2,
  ShieldCheck,
  RotateCcw,
  Check,
  Upload,
  Square,
  Contrast,
} from "lucide-react";
import { createWorker } from "tesseract.js";
import { fields, forms, clean, valid, parse } from "./form.js";
import "./studio.css";
import "../extension/audio/en0.js";
import "../extension/audio/en1.js";
import "../extension/audio/hi0.js";
import "../extension/audio/hi1.js";
import "../extension/audio/mr0.js";
import "../extension/audio/mr1.js";
const languages = ["en", "mr", "hi"];
const icons = [GraduationCap, School, BriefcaseBusiness];
const player = new Audio();
const byId = (k) => document.getElementById(k);
function Studio() {
  const [l, L] = useState(0),
    [mode, M] = useState(0),
    [active, A] = useState("name"),
    [data, D] = useState({}),
    [error, E] = useState(false),
    [dialog, P] = useState(null),
    [notice, N] = useState(""),
    [busy, B] = useState(false),
    [mic, R] = useState(false),
    [contrast, C] = useState(false),
    [playing, S] = useState(false),
    [query, Q] = useState("");
  const listener = useRef(null),
    popup = useRef(null),
    run = useRef(0);
  const t = (...a) => a[l],
    lang = languages[l],
    keys = forms[mode],
    v = data[mode] || {},
    count = keys.filter((k) => valid(k, v[k])).length;
  const titles = [
    t("Scholarship", "शिष्यवृत्ती", "छात्रवृत्ति"),
    t("Admission", "प्रवेश", "प्रवेश"),
    t("Job application", "नोकरी", "नौकरी"),
  ];
  const label = (k) => fields[k][l],
    hint = (k) => BA.text[k][BA.langs.indexOf(lang)];
  const cancel = t("Cancel", "रद्द करा", "रद्द करें"),
    apply = t("Apply details", "माहिती भरा", "जानकारी भरें"),
    review = t("Review form", "अर्ज तपासा", "फ़ॉर्म जाँचें"),
    finish = t("Finish demo", "सराव पूर्ण करा", "अभ्यास पूरा करें");
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (dialog) popup.current.showModal();
    else popup.current.close();
  }, [dialog?.type]);
  function put(values) {
    D((prev) => ({ ...prev, [mode]: { ...prev[mode], ...values } }));
  }
  function stop() {
    player.pause();
    S(false);
    if (listener.current) {
      const r = listener.current;
      listener.current = null;
      r.abort();
    }
    R(false);
  }
  function reset() {
    stop();
    run.current++;
    B(false);
    D({});
    A("name");
    E(false);
    P(null);
    N("");
    Q("");
    M(0);
  }
  function focus(k) {
    stop();
    A(k);
    byId(k).focus();
  }
  function read(k) {
    stop();
    N("");
    player.src = BA.audio[lang][k];
    player.onended = () => S(false);
    S(true);
    player.play().catch((e) => {
      if (e.name !== "AbortError") {
        S(false);
        N(hint(k));
      }
    });
  }
  const fail = t(
    "Could not hear you. Check microphone permissions or type instead.",
    "आवाज ऐकू आला नाही. माइक तपासा किंवा टाइप करा.",
    "आवाज़ नहीं आई। माइक जाँचें या टाइप करें।",
  );
  function dictate() {
    stop();
    P(null);
    N("");
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition)
      return N(
        t(
          "Voice input unavailable. Type or use Chrome.",
          "आवाज सुविधा उपलब्ध नाही. टाइप करा.",
          "आवाज़ की सुविधा उपलब्ध नहीं है। टाइप करें।",
        ),
      );
    try {
      const r = new Recognition();
      listener.current = r;
      r.lang = lang + "-IN";
      R(true);
      r.onerror = () => {
        if (listener.current === r) {
          N(fail);
          R(false);
          listener.current = null;
        }
      };
      r.onend = () => {
        if (listener.current === r) {
          R(false);
          listener.current = null;
          N(fail);
        }
      };
      r.onresult = (e) => {
        if (listener.current !== r) return;
        listener.current = null;
        R(false);
        const s = e.results[0][0].transcript.trim(),
          cmd = s.toLowerCase().replace(/[.।]$/, "");
        if (["next", "पुढे", "आगे", "previous", "मागे", "पीछे"].includes(cmd)) {
          const offset = ["next", "पुढे", "आगे"].includes(cmd) ? 1 : -1;
          return focus(
            keys[
              Math.max(
                0,
                Math.min(keys.length - 1, keys.indexOf(active) + offset),
              )
            ],
          );
        }
        if (["repeat", "पुन्हा", "दोहराओ"].includes(cmd)) return read(active);
        if (["stop", "थांब", "रुको"].includes(cmd)) return stop();
        P({ type: "fill", values: { [active]: clean(active, s) } });
      };
      r.start();
    } catch {
      stop();
      N(fail);
    }
  }
  const bad = t(
    "Choose an English PNG or JPG under 4 MB with labelled fields.",
    "इंग्रजी लेबल असलेला ४ MB पेक्षा लहान PNG किंवा JPG निवडा.",
    "अंग्रेज़ी लेबल वाला ४ MB से छोटा PNG या JPG चुनें।",
  );
  async function scan(file) {
    stop();
    B(true);
    N("");
    const id = ++run.current;
    let worker;
    try {
      const blob = file || (await (await fetch("/sample.png")).blob());
      if (
        !["image/png", "image/jpeg"].includes(blob.type) ||
        blob.size > 4194304
      )
        throw Error();
      const img = await createImageBitmap(blob);
      const size = img.width * img.height;
      img.close();
      if (size > 1e7) throw Error();
      worker = await createWorker("eng", 1, {
        workerPath: location.origin + "/worker.min.js",
        corePath: location.origin + "/tesseract-core-lstm.wasm.js",
        langPath: location.origin,
        workerBlobURL: false,
        cacheMethod: "none",
      });
      await worker.setParameters({ tessedit_pageseg_mode: "6" });
      const result = await worker.recognize(blob);
      const values = parse(result.data.text, keys);
      if (!Object.keys(values).length) throw Error();
      if (id === run.current) P({ type: "fill", values });
    } catch {
      if (id === run.current) N(bad);
    } finally {
      if (worker) await worker.terminate();
      if (id === run.current) B(false);
    }
  }
  function check() {
    stop();
    E(true);
    const k = keys.find((k) => !valid(k, v[k]));
    if (k) return focus(k);
    P({
      type: "review",
      values: Object.fromEntries(keys.map((k) => [k, clean(k, v[k])])),
    });
  }
  const fill = dialog?.type === "fill",
    done = dialog?.type === "done",
    voice = dialog?.type === "voice";
  return (
    <div
      className={contrast ? "contrast" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") stop();
      }}
    >
      <header>
        <div className="bar">
          <strong>
            <i>
              <AudioLines />
            </i>
            BharatAccess <em>AI</em>
          </strong>
          <button
            aria-pressed={contrast}
            onClick={() => C(!contrast)}
            aria-label={t("High contrast", "उच्च कॉन्ट्रास्ट", "उच्च कंट्रास्ट")}
          >
            <Contrast />
          </button>
          {["English", "मराठी", "हिन्दी"].map((s, i) => (
            <button
              lang={languages[i]}
              key={s}
              aria-pressed={l === i}
              onClick={() => {
                stop();
                L(i);
                N("");
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <h1>{t("Guided forms", "अर्ज मार्गदर्शन", "फ़ॉर्म सहायता")}</h1>
            <p>
              {t(
                "Practise with fictional details. Nothing is submitted.",
                "काल्पनिक माहिती वापरा. अर्ज कुठेही पाठवला जाणार नाही.",
                "काल्पनिक जानकारी भरें। फ़ॉर्म कहीं जमा नहीं होगा।",
              )}
            </p>
          </div>
          <button onClick={reset}>
            <RotateCcw />
            {t("Clear all", "सर्व साफ करा", "सब हटाएँ")}
          </button>
        </div>
        <nav>
          {titles.map((s, i) => {
            const Icon = icons[i];
            return (
              <button
                key={i}
                aria-pressed={mode === i}
                disabled={busy}
                onClick={() => {
                  stop();
                  M(i);
                  A("name");
                  N("");
                  Q("");
                  E(false);
                }}
              >
                <Icon />
                {s}
              </button>
            );
          })}
        </nav>
        <section>
          <article>
            <div className="row">
              <h2>{titles[mode]}</h2>
              <b aria-live="polite">
                {count} / {keys.length} {t("complete", "पूर्ण", "पूरे")}
              </b>
            </div>
            <progress
              max={keys.length}
              value={count}
              aria-label={titles[mode]}
            />
            <div className="grid">
              {keys.map((k) => {
                const invalid = (error || v[k]) && !valid(k, v[k]);
                return (
                  <label key={k} className={active === k ? "current" : ""}>
                    {label(k)}
                    <input
                      id={k}
                      autoComplete="off"
                      maxLength={100}
                      value={v[k] || ""}
                      placeholder={fields[k][3]}
                      aria-invalid={!!invalid}
                      aria-describedby={invalid ? k + "err" : undefined}
                      inputMode={
                        k === "income"
                          ? "numeric"
                          : k === "score"
                            ? "decimal"
                            : k === "email"
                              ? "email"
                              : "text"
                      }
                      onFocus={() => {
                        stop();
                        A(k);
                        N("");
                      }}
                      onChange={(e) => put({ [k]: e.target.value })}
                    />
                    {invalid && (
                      <small id={k + "err"}>
                        {k === "score"
                          ? "0–100"
                          : t(
                              "Check this field",
                              "माहिती तपासा",
                              "जानकारी जाँचें",
                            ) +
                            " · " +
                            fields[k][3]}
                      </small>
                    )}
                  </label>
                );
              })}
            </div>
            <footer>
              <span>
                <ShieldCheck />
                {t("In memory only", "फक्त मेमरीमध्ये", "केवल मेमोरी में")}
              </span>
              <button className="primary" onClick={check} disabled={busy}>
                {review}
                <ArrowRight />
              </button>
            </footer>
          </article>
          <aside>
            <div className="voice">
              <div className="row">
                <h2>{t("Voice guide", "आवाज सहाय्य", "आवाज़ सहायता")}</h2>
                <div className="wave" aria-hidden="true">
                  {[6, 12, 21, 11, 27, 36, 19, 12, 26, 17, 9, 5].map((h, i) => (
                    <i key={i} style={{ height: h }} />
                  ))}
                </div>
              </div>
              <b>{label(active)}</b>
              <p aria-live="polite">
                {mic ? t("Listening…", "ऐकतोय…", "सुन रहे हैं…") : hint(active)}
              </p>
              <div className="actions">
                {playing || mic ? (
                  <button onClick={stop}>
                    <Square />
                    {t("Stop", "थांबा", "रुकें")}
                  </button>
                ) : (
                  <>
                    <button onClick={() => read(active)}>
                      <Volume2 />
                      {t("Listen", "ऐका", "सुनें")}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => P({ type: "voice" })}
                    >
                      <Mic />
                      {t("Speak", "बोला", "बोलें")}
                    </button>
                  </>
                )}
              </div>
            </div>
            <article>
              <h2>
                <ScanLine />
                {t("Scan a document", "कागदपत्र स्कॅन करा", "दस्तावेज़ स्कैन करें")}
              </h2>
              <p>
                {t(
                  "English JPG or PNG, up to 4 MB. Scanned in this browser.",
                  "इंग्रजी JPG किंवा PNG, ४ MB पर्यंत. स्कॅन याच ब्राउझरमध्ये होतो.",
                  "अंग्रेज़ी JPG या PNG, ४ MB तक। स्कैन इसी ब्राउज़र में होता है।",
                )}
              </p>
              <input
                type="file"
                hidden
                id="file"
                accept="image/png,image/jpeg"
                onChange={(e) => {
                  if (e.target.files[0]) scan(e.target.files[0]);
                  e.target.value = "";
                }}
              />
              <div className="actions">
                <button disabled={busy} onClick={() => byId("file").click()}>
                  <Upload />
                  {t("Upload", "अपलोड", "अपलोड")}
                </button>
                <button disabled={busy} onClick={() => scan()}>
                  {t("Try sample", "नमुना वापरा", "नमूना आज़माएँ")}
                </button>
              </div>
            </article>
            <div role="status">
              {busy ? t("Scanning…", "स्कॅन सुरू आहे…", "स्कैन जारी है…") : notice}
            </div>
          </aside>
        </section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const k = BA.classify(query),
              i = titles.indexOf(query.trim());
            if (i >= 0)
              return document.querySelectorAll("nav button")[i].click();
            if (keys.includes(k)) {
              focus(k);
              read(k);
            } else
              N(
                t(
                  "No clear match. Choose a field.",
                  "रकाना निवडा.",
                  "फ़ील्ड चुनें।",
                ),
              );
          }}
        >
          <input
            aria-label={t("Find a field", "रकाना शोधा", "फ़ील्ड खोजें")}
            placeholder={t(
              "Find a field, e.g. yearly earnings",
              "प्रश्न विचारा…",
              "फ़ील्ड खोजें…",
            )}
            value={query}
            maxLength={120}
            onChange={(e) => Q(e.target.value)}
          />
          <button>{t("Find & listen", "पाठवा", "खोजें")}</button>
        </form>
      </main>
      <dialog ref={popup} aria-labelledby="prompt" onCancel={() => P(null)}>
        <h2 id="prompt">
          {done
            ? t("Practice complete", "सराव पूर्ण", "अभ्यास पूरा")
            : voice
              ? label(active)
              : fill
                ? t("Check suggestions", "माहिती तपासा", "सुझाव जाँचें")
                : review}
        </h2>
        {voice && (
          <p>
            {t(
              "Your browser may send speech to its provider. Use fictional answers. Say next, previous, repeat or stop.",
              "ब्राउझर आवाज सेवा प्रदात्याला पाठवू शकतो. काल्पनिक माहिती वापरा. पुढे, मागे, पुन्हा किंवा थांब म्हणा.",
              "ब्राउज़र आवाज़ सेवा प्रदाता को भेज सकता है। काल्पनिक जानकारी दें। आगे, पीछे, दोहराओ या रुको कहें।",
            )}
          </p>
        )}
        {done && (
          <p>
            {t(
              "Answers cleared. Nothing submitted.",
              "माहिती पुसली. अर्ज पाठवला नाही.",
              "जानकारी हटा दी। फ़ॉर्म जमा नहीं हुआ।",
            )}
          </p>
        )}
        {fill && (
          <p>
            {t(
              "Edit before applying. These fields will replace existing answers.",
              "तपासून बदला. जुन्या उत्तरांऐवजी ही माहिती भरली जाईल.",
              "जाँच लें। पुराने उत्तर बदल जाएँगे।",
            )}
          </p>
        )}
        {Object.entries(dialog?.values || {}).map(([k, s]) => (
          <label key={k}>
            {label(k)}
            {fill ? (
              <input
                value={s}
                maxLength={100}
                aria-invalid={!valid(k, s)}
                onChange={(e) =>
                  P({
                    ...dialog,
                    values: { ...dialog.values, [k]: e.target.value },
                  })
                }
              />
            ) : (
              <p>{s}</p>
            )}
          </label>
        ))}
        <div className="actions">
          {!done && <button onClick={() => P(null)}>{cancel}</button>}
          <button
            className="primary"
            disabled={
              fill &&
              Object.entries(dialog.values).some(([k, s]) => !valid(k, s))
            }
            onClick={() => {
              if (done) return reset();
              if (voice) return dictate();
              if (fill) {
                put(dialog.values);
                P(null);
              } else {
                reset();
                P({ type: "done" });
              }
            }}
          >
            <Check />
            {done
              ? t("Start again", "पुन्हा सुरू करा", "फिर शुरू करें")
              : voice
                ? t("Start microphone", "माइक सुरू करा", "माइक चालू करें")
                : fill
                  ? apply
                  : finish}
          </button>
        </div>
      </dialog>
    </div>
  );
}
createRoot(byId("root")).render(<Studio />);
