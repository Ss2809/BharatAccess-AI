// Serve only the synthetic practice form on loopback.
const html = require("node:fs").readFileSync(
  __dirname + "/public/copilot.html",
);
require("node:http")
  .createServer((req, res) => {
    if (req.method !== "GET" || req.url !== "/") {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {
      "Content-Type": "text/html;charset=utf-8",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; frame-ancestors 'none'; media-src data:",
    });
    res.end(html);
  })
  .listen(4178, "127.0.0.1", () =>
    console.log("Open http://127.0.0.1:4178 in Chrome. Press Ctrl+C to stop."),
  );
