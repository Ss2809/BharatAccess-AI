import test from "node:test";
import assert from "node:assert/strict";
import { valid, parse, forms, clean } from "../src/form.js";
test("label retrieval and abstention", () => {
  for (const [s, k] of [
    ["yearly household earnings", "income"],
    ["technical abilities", "skill"],
    ["अर्जदाराचे नाव", "name"],
    ["आवेदक का नाम", "name"],
    ["OTP", undefined],
    ["account name", undefined],
    ["unknown", undefined],
  ])
    assert.equal(BA.classify(s), k);
});
test("reject out-of-scope, duplicate and sensitive fields", () => {
  assert.deepEqual(
    parse(
      "Full name: Asha\nCity: Pune\nTown: Satara\nOTP: 123456\nCourse: BA\nEmail: invalid",
      forms[2],
    ),
    { name: "Asha" },
  );
});
test("Indian values, email and percentages", () => {
  assert.equal(clean("income", "₹ १,८०,०००"), "180000");
  assert.equal(clean("email", "asha at example dot org"), "asha@example.org");
  assert.ok(valid("score", "१००%"));
  for (const s of ["-1", "101", "100.01", "NaN", ""])
    assert.ok(!valid("score", s));
});
