// Pure field rules, shared by the extension window and the isolated content script.
(() => {
  const titles = {
    first: ["पहिले नाव", "पहला नाम", "First name"],
    last: ["आडनाव", "उपनाम", "Surname"],
    name: ["पूर्ण नाव", "पूरा नाम", "Full name"],
    email: ["ईमेल", "ईमेल", "Email"],
    phone: ["मोबाईल", "मोबाइल", "Mobile"],
    city: ["शहर", "शहर", "City"],
    postal: ["पिन कोड", "पिन कोड", "PIN code"],
    address: ["पत्ता", "पता", "Address"],
    course: ["अभ्यासक्रम", "कोर्स", "Course"],
    income: ["वार्षिक उत्पन्न", "सालाना आय", "Annual income"],
    score: ["टक्केवारी", "प्रतिशत", "Percentage"],
    skill: ["कौशल्ये", "कौशल", "Skills"],
    dob: ["जन्मतारीख", "जन्मतिथि", "Birth date"],
  };
  function clean(k, s) {
    s = s.trim();
    if (["score", "income", "phone", "postal", "dob"].includes(k))
      s = s.replace(/[०-९]/g, (d) => d.charCodeAt(0) - 2406);
    if (k === "email")
      s = s
        .replace(/\s+(?:at|अॅट|एट)\s+/gi, "@")
        .replace(/\s+(?:dot|डॉट)\s+/gi, ".");
    if (k === "income") {
      s = s.replace(/^₹\s*/, "").replace(/\s*(?:rupees|रुपये)$/i, "");
      if (/^\d{1,3}(?:,\d{2})*,\d{3}$|^\d{1,3}(?:,\d{3})+$/.test(s))
        s = s.replaceAll(",", "");
    }
    if (k === "score") s = s.replace(/\s*(?:%|percent|टक्के|प्रतिशत)$/i, "");
    if (k === "phone" || k === "postal") s = s.replace(/[ ()-]/g, "");
    if (k === "dob")
      s = s.replace(/^(\d{2})[/-](\d{2})[/-](\d{4})$/, "$3-$2-$1");
    return s;
  }
  function issue(k, s) {
    if (!s || s.length > 160 || /[\x00-\x1f]/.test(s)) return "invalid";
    if (
      ["name", "first", "last", "city"].includes(k) &&
      (!/^[\p{L}\p{M} .’'-]+$/u.test(s) || !/\p{L}/u.test(s))
    )
      return "letters";
    if (k === "email" && !/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(s))
      return "mail";
    if (k === "phone" && !/^(?:\+91)?[6-9]\d{9}$/.test(s)) return "mobile";
    if (k === "postal" && !/^[1-9]\d{5}$/.test(s)) return "pin";
    if (
      k === "score" &&
      (!/^\d{1,3}(?:\.\d{1,2})?$/.test(s) || Number(s) > 100)
    )
      return "marks";
    if (k === "income" && !/^\d{1,12}$/.test(s)) return "amount";
    if (k === "dob") {
      const d = new Date(s + "T00:00:00Z");
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
        isNaN(d) ||
        d.toISOString().slice(0, 10) !== s ||
        d > Date.now()
      )
        return "date";
    }
    return "";
  }
  function extract(text) {
    const found = new Map(),
      seen = new Set();
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*([^:=]{1,70}?)\s*[:=]\s*(.{1,160})$/);
      if (
        !m ||
        /otp|bank|pan\b|aadhaar|aadhar|card|account|पासवर्ड|आधार|ओटीपी|guardian|father|mother|spouse|parent|emergency|खाता|खाते/i.test(
          m[1],
        )
      )
        continue;
      const k =
        Object.keys(titles).find((key) => titles[key].includes(m[1])) ||
        {
          phone: "phone",
          "mobile number": "phone",
          "pin code": "postal",
          "date of birth": "dob",
          dob: "dob",
          address: "address",
          "first name": "first",
          "last name": "last",
          "मोबाईल क्रमांक": "phone",
          "मोबाइल नंबर": "phone",
        }[m[1].toLowerCase()] ||
        BA.classify(m[1]);
      if (!Object.hasOwn(titles, k)) continue;
      if (seen.has(k)) {
        found.delete(k);
        continue;
      }
      seen.add(k);
      const value = clean(k, m[2]);
      if (!issue(k, value)) found.set(k, value);
    }
    return found;
  }
  globalThis.BAForms = { titles, clean, issue, extract };
})();
