import test from "node:test";
import assert from "node:assert/strict";
import "../extension/labels.js";
import "../extension/rules.js";
const { clean, issue, extract } = globalThis.BAForms;
test("Marathi amount, phone and percentage", () => {
  assert.equal(clean("income", "₹ १,८०,०००"), "180000");
  assert.equal(clean("phone", "९८७६५ ४३२१०"), "9876543210");
  assert.equal(clean("score", "८२ टक्के"), "82");
  assert.equal(issue("score", "101"), "marks");
  assert.equal(issue("phone", "12345"), "mobile");
});
test("calendar, postal code and spoken email", () => {
  assert.equal(issue("dob", clean("dob", "29/02/2023")), "date");
  assert.equal(issue("dob", clean("dob", "29/02/2024")), "");
  assert.equal(issue("postal", "411014"), "");
  assert.equal(issue("postal", "1234"), "pin");
  assert.equal(clean("email", "asha at example dot org"), "asha@example.org");
});
test("multilingual labelled documents and ambiguous input", () => {
  const map = extract(
    "पूर्ण नाव: आशा पाटील\nईमेल: asha@example.org\nसालाना आय: १५००००\nOTP: 56789\nCity: Pune\nTown: Satara\nCard number: 1111",
  );
  assert.deepEqual(Object.fromEntries(map), {
    name: "आशा पाटील",
    email: "asha@example.org",
    income: "150000",
  });
});
