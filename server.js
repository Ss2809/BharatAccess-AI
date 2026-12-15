import express from "express";
import { MongoClient } from "mongodb";
import { spawn } from "node:child_process";
const app = express();
const port = Number(process.env.PORT || 3000);
const ai = spawn(
  process.env.PYTHON || "python",
  ["-m", "uvicorn", "service:app", "--port", "8771", "--no-access-log"],
  { stdio: "inherit" },
);
ai.on("error", () => console.error("Activate the Python environment first."));
ai.on("exit", () => process.exit(1));
process.on("exit", () => ai.kill());
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => process.exit());
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && req.get("X-Practice") !== "1")
    return res.sendStatus(403);
  next();
});
app.use(
  express.static("public"),
  express.static("dist"),
  express.json({ limit: "16kb" }),
);
for (const route of ["guide", "scan"]) {
  app.post(
    "/api/" + route,
    express.raw({ type: "application/octet-stream", limit: "4mb" }),
    async (req, res) => {
      const scan = route === "scan";
      if (scan !== Buffer.isBuffer(req.body)) return res.sendStatus(400);
      try {
        const r = await fetch("http://127.0.0.1:8771/" + route, {
          method: "POST",
          headers: {
            "content-type": scan
              ? "application/octet-stream"
              : "application/json",
          },
          body: scan ? req.body : JSON.stringify(req.body),
          signal: AbortSignal.timeout(25000),
        });
        if (!r.ok) return res.sendStatus(r.status);
        res.json(await r.json());
      } catch {
        return res.sendStatus(503);
      }
    },
  );
}
// Optional, aggregate counters only. No documents or applicant records.
const db = process.env.MONGODB_URI
  ? new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 2000 })
      .db("bharataccess")
      .collection("counts")
  : null;
app.post("/api/completed", async (req, res) => {
  const id = req.body?.id;
  if (!["scholarship", "admission", "job"].includes(id))
    return res.sendStatus(400);
  if (db)
    await db.updateOne({ _id: id }, { $inc: { total: 1 } }, { upsert: true });
  res.sendStatus(204);
});
app.use((err, req, res, next) => res.sendStatus(err.status || 503));
app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("BharatAccess • http://localhost:" + port),
);
