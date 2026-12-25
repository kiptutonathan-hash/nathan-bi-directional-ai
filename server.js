
const http = require("http");

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/health" && req.method === "GET") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      project: "NATHAN BI-DIRECTIONAL AI",
      engine: "TRIAD 1",
      backend: "online",
      mt5_connected: false
    }));
  }

  if (req.url === "/api/status" && req.method === "GET") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      connected: false,
      accounts: [],
      trading_enabled: false
    }));
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("NATHAN BI-DIRECTIONAL AI backend started");
});
