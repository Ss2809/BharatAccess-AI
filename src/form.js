import "../extension/labels.js";
export const fields = {
  name: ["Full name", "पूर्ण नाव", "पूरा नाम", "Asha Patil"],
  email: ["Email address", "ईमेल", "ईमेल", "asha@example.org"],
  city: ["City", "शहर", "शहर", "Pune"],
  course: ["Course", "अभ्यासक्रम", "कोर्स", "Computer Engineering"],
  income: [
    "Annual family income (₹)",
    "वार्षिक उत्पन्न (₹)",
    "सालाना आय (₹)",
    "180000",
  ],
  score: ["Marks (%)", "टक्केवारी (%)", "अंक (%)", "83"],
  skill: ["Key skills", "कौशल्ये", "कौशल", "Java, React"],
};
export const forms = [
  ["name", "email", "city", "course", "income", "score"],
  ["name", "email", "city", "course", "score"],
  ["name", "email", "city", "skill"],
];
export function clean(k, s) {
  s = s.trim();
  if (k === "income" || k === "score")
    return s
      .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 2406)
      .replace(k === "income" ? /^₹\s*|,(?=\d{2,3}(?:,|$))/g : /\s*%$/g, "");
  if (k === "email")
    return s.replace(/\s+at\s+/gi, "@").replace(/\s+dot\s+/gi, ".");
  return s;
}
export function valid(k, s = "") {
  s = clean(k, s);
  if (!s || s.length > 100) return false;
  if (k === "email") return /^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(s);
  if (k === "income") return /^\d{1,12}$/.test(s);
  if (k === "score")
    return /^\d{1,3}(?:\.\d{1,2})?$/.test(s) && Number(s) <= 100;
  if (["name", "city"].includes(k))
    return /^[\p{L}\p{M} .’'-]+$/u.test(s) && /\p{L}/u.test(s);
  return /[\p{L}]/u.test(s);
}
export function parse(text, keys) {
  const found = {},
    seen = new Set();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([^:=]{1,80})[:=]\s*(.{1,100})$/);
    if (!m) continue;
    const k = BA.classify(m[1]);
    if (!keys.includes(k)) continue;
    if (seen.has(k)) {
      delete found[k];
      continue;
    }
    seen.add(k);
    if (valid(k, m[2])) found[k] = clean(k, m[2]);
  }
  return found;
}
