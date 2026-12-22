// Run after npm run build. Only copy browser assets into a dedicated Serverpod project.
import { readFileSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
const dir = resolve(process.argv[2] || "");
const server = join(dir, "lib", "server.dart");
if (
  !existsSync(server) ||
  !existsSync(join(dir, "pubspec.yaml")) ||
  !readFileSync(server, "utf8").includes("web/app")
) {
  throw Error(
    "Pass the generated *_server folder with a web/app route mounted at /.",
  );
}
const out = join(dir, "web", "app");
const files = [
  "index.html",
  "studio.js",
  "studio.css",
  "sample.png",
  "eng.traineddata.gz",
  "worker.min.js",
  "tesseract-core-lstm.wasm.js",
];
for (const f of files) {
  if (!existsSync(join("dist", f))) throw Error("Run npm run build first");
  if (existsSync(join(out, f)) && !process.argv.includes("--replace-demo"))
    throw Error(
      "Existing build detected. Only use --replace-demo to refresh your dedicated demo.",
    );
}
mkdirSync(out, { recursive: true });
for (const f of files) copyFileSync(join("dist", f), join(out, f));
console.log(
  "Demo staged in",
  out,
  "Verify the root route before launching Serverpod Cloud.",
);
