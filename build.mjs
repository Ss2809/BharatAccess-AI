import { build } from "esbuild";
import { copyFileSync as copy, mkdirSync } from "node:fs";
mkdirSync("dist", { recursive: true });
await build({
  entryPoints: ["src/app.jsx", "src/studio.jsx"],
  bundle: true,
  minify: true,
  outdir: "dist",
});
for (const path of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  copy("node_modules/" + path, "dist/" + path.split("/").pop());
}
for (const file of ["sample.png", "index.html"])
  copy("public/" + file, "dist/" + file);
