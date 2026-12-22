import express from "express";
express()
  .use(express.static("dist"))
  .listen(4173, "127.0.0.1", () => console.log("http://localhost:4173"));
