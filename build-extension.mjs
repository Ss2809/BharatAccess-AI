import { mkdirSync, copyFileSync, existsSync } from "node:fs";
const out = "extension/vendor/";
mkdirSync(out, { recursive: true });
copyFileSync("public/sample.png", out + "sample.png");
const dependencies = [
  "tesseract.js/dist/tesseract.min.js",
  "tesseract.js/dist/worker.min.js",
  "tesseract.js/dist/tesseract.min.js.LICENSE.txt",
  "tesseract.js/dist/worker.min.js.LICENSE.txt",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  ...["eng", "mar", "hin"].map(
    (lang) =>
      "@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
  ),
];
for (const path of dependencies)
  copyFileSync("node_modules/" + path, out + path.split("/").pop());
for (const name of ["tesseract.js", "tesseract.js-core"]) {
  const src = "node_modules/" + name + "/LICENSE";
  if (existsSync(src)) copyFileSync(src, out + name + ".LICENSE.txt");
}
console.log("Ready. Load the extension folder in chrome://extensions.");
