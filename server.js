
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 10000;
const INDEX = path.join(__dirname, "index.html");

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      project: "NATHAN BI-DIRECTIONAL AI",
      backend: "online",
      mt5_connected: false
    }));
  }

  if (req.url === "/api/status") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      connected: false,
      accounts: [],
      trading_enabled: false
    }));
  }

  if (req.url === "/" || req.url === "/index.html") {
    fs.readFile(INDEX, (error, data) => {
      if (error) {
        console.error("Homepage error:", error);
        res.writeHead(500);
        return res.end("Homepage could not be loaded");
      }

      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8"
      });
      res.end(data);
    });
    return;
  }

  res.writeHead(404, {
    "Content-Type": "text/plain"
  });
  res.end("Not found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("NATHAN BI-DIRECTIONAL AI started on port " + PORT);
});
