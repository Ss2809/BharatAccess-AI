globalThis.BA = {
  langs: ["mr", "hi", "en"],
  text: {
    name: [
      "इथे तुमचे पूर्ण नाव टाका.",
      "यहाँ अपना पूरा नाम लिखें।",
      "Enter your full name here.",
    ],
    first: [
      "इथे तुमचे पहिले नाव टाका.",
      "अपना पहला नाम लिखें।",
      "Enter your first name.",
    ],
    last: ["इथे तुमचे आडनाव टाका.", "अपना उपनाम लिखें।", "Enter your last name."],
    email: [
      "इथे तुमचा ईमेल पत्ता टाका.",
      "यहाँ अपना ईमेल पता लिखें।",
      "Enter your email address.",
    ],
    city: [
      "इथे तुमच्या शहराचे नाव टाका.",
      "अपने शहर का नाम लिखें।",
      "Enter your city.",
    ],
    course: [
      "इथे तुमच्या अभ्यासक्रमाचे नाव टाका.",
      "अपने कोर्स का नाम लिखें।",
      "Enter your course name.",
    ],
    income: [
      "वार्षिक कौटुंबिक उत्पन्न रुपयांत टाका.",
      "परिवार की सालाना आय रुपये में लिखें।",
      "Enter your annual family income in rupees.",
    ],
    score: [
      "मागील परीक्षेतील टक्केवारी टाका.",
      "पिछली परीक्षा के अंक प्रतिशत में लिखें।",
      "Enter your previous exam percentage.",
    ],
    skill: ["तुमची कौशल्ये लिहा.", "अपने कौशल लिखें।", "List your skills."],
    phone: [
      "तुमचा मोबाईल नंबर टाका.",
      "अपना मोबाइल नंबर लिखें।",
      "Enter your phone number.",
    ],
    dob: [
      "तुमची जन्मतारीख टाका.",
      "अपनी जन्म तिथि भरें।",
      "Enter your date of birth.",
    ],
    address: ["इथे तुमचा पत्ता टाका.", "यहाँ अपना पता लिखें।", "Enter your address."],
    postal: [
      "पोस्टाचा पिन कोड टाका.",
      "डाक का पिन कोड भरें।",
      "Enter your postal code.",
    ],
    form: [
      "अर्ज आढळला. रकाना निवडा.",
      "फॉर्म मिला। कोई फ़ील्ड चुनें।",
      "Form found. Choose a field.",
    ],
    done: ["अर्ज तपासा.", "फॉर्म जाँचें।", "Review your form."],
    empty: [
      "ओळखीचा रकाना सापडला नाही.",
      "कोई परिचित फ़ील्ड नहीं मिली।",
      "No supported field found.",
    ],
    test: [
      "नमस्कार. आवाज सुरू आहे.",
      "नमस्ते। आवाज़ चालू है।",
      "Hello. Voice guidance is ready.",
    ],
    assist: ["अर्ज भरण्यास मदत घ्या", "फ़ॉर्म भरने में मदद लें", "Open form copilot"],
    start: ["आवाज सुरू करा", "आवाज़ शुरू करें", "Start voice"],
    stop: ["आवाज थांबवा", "आवाज़ रोकें", "Stop voice"],
    next: ["पुढचा रकाना", "अगला फ़ील्ड", "Next field"],
    repeat: ["पुन्हा ऐका", "फिर सुनें", "Repeat"],
    demo: ["आवाज तपासा", "आवाज़ जाँचें", "Test sound"],
    auto: [
      "या साइटवर आपोआप सुरू करा",
      "इस साइट पर अपने आप शुरू करें",
      "Auto-start on this site",
    ],
    remove: [
      "या साइटवरील परवानगी काढा",
      "इस साइट की अनुमति हटाएँ",
      "Remove access for this site",
    ],
    privacy: [
      "उत्तरांची खात्री करूनच ती साइटवर भरा.",
      "उत्तर जाँचकर ही साइट पर भरें।",
      "Review answers before filling. Sites can see filled values immediately.",
    ],
    choose: ["भाषा निवडा", "भाषा चुनें", "Choose language"],
    save: ["भाषा जतन करा", "भाषा सेव करें", "Save language"],
    saved: [
      "भाषा जतन झाली. फॉर्म उघडून एक्स्टेंशन सुरू करा.",
      "भाषा सेव हुई। फॉर्म खोलकर एक्सटेंशन शुरू करें।",
      "Language saved. Open a form and start the extension.",
    ],
    blocked: [
      "सामान्य वेबपेज उघडा आणि परवानगी तपासा.",
      "वेब पेज खोलें और अनुमति जाँचें।",
      "Open an ordinary web page and check site access.",
    ],
    muted: ["आवाज बंद आहे.", "आवाज़ बंद है।", "Voice paused."],
    fail: [
      "आवाज तपासा किंवा पेज रीलोड करा.",
      "आवाज़ जाँचें या पेज रीलोड करें।",
      "Check audio or reload the page.",
    ],
  },
};

// Local nearest-neighbour model. Only label text is classified, never form values.
BA.classify = (() => {
  const examples = {
    name: "full name|applicant name|student name|legal name|candidate name|name of applicant|name|पूर्ण नाव|पूरा नाम|अर्जदाराचे नाव|आवेदक का नाम",
    email: "email|email address|contact email|electronic mail|ईमेल",
    city: "city|town|city of residence|current municipality|locality|शहर|गाव",
    income:
      "annual income|yearly earnings|family income|household income|annual family income|वार्षिक उत्पन्न|सालाना आय|परिवार की आय",
    course:
      "degree|course|programme of study|academic program|course of study|अभ्यासक्रम|कोर्स",
    score:
      "marks|percentage|academic percentage|score|exam result|टक्केवारी|प्रतिशत",
    skill: "skills|technical abilities|key competencies|expertise|कौशल्य|कौशल",
  };
  const grams = (s) => {
    const a = new Set();
    for (const w of s
      .toLowerCase()
      .split(/[^\p{L}\p{M}]+/u)
      .filter(Boolean)) {
      const t = " " + w + " ";
      for (let i = 0; i < t.length - 2; i++) a.add(t.slice(i, i + 3));
    }
    return a;
  };
  const rows = Object.entries(examples).flatMap(([k, s]) =>
    s.split("|").map((v) => [k, grams(v)]),
  );
  const df = new Map();
  for (const [, row] of rows)
    for (const g of row) df.set(g, (df.get(g) || 0) + 1);
  const weight = (g) =>
    (1 + Math.log((rows.length + 1) / (1 + (df.get(g) || 0)))) ** 2;
  const norm = (x) => Math.sqrt([...x].reduce((s, g) => s + weight(g), 0)) || 1;
  return (label) => {
    if (
      !label ||
      label.length > 120 ||
      /password|otp|pin\b|card|account|aadha|aadhar|bank|secret|guardian|father|mother|company|school name|पासवर्ड|आधार|खाते|खाता/i.test(
        label,
      )
    )
      return;
    const x = grams(label),
      n = norm(x),
      scores = {};
    for (const [k, row] of rows) {
      const similarity =
        [...row].reduce((s, g) => s + (x.has(g) ? weight(g) : 0), 0) /
        (n * norm(row));
      scores[k] = Math.max(scores[k] || 0, similarity);
    }
    const [best, next] = Object.keys(scores).sort(
      (a, b) => scores[b] - scores[a],
    );
    if (scores[best] >= 0.49 && scores[best] - scores[next] > 0.1) return best;
  };
})();
