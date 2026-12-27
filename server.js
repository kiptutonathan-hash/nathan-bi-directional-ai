
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 10000);
const INDEX = path.join(__dirname, "index.html");
const BRIDGE_TOKEN = process.env.MT5_BRIDGE_TOKEN || "";

const accounts = new Map();
const STALE_AFTER_MS = 120000;

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 20000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function authorized(req) {
  return BRIDGE_TOKEN &&
    req.headers.authorization === "Bearer " + BRIDGE_TOKEN;
}

function cleanText(value, max = 80) {
  return String(value ?? "").replace(/[<>]/g, "").slice(0, max);
}

function publicAccounts() {
  const now = Date.now();
  const result = [];

  for (const [key, item] of accounts.entries()) {
    if (now - item.lastSeen <= STALE_AFTER_MS) {
      result.push({
        id: key.slice(-4).padStart(4, "*"),
        server: item.server,
        currency: item.currency,
        balance: item.balance,
        equity: item.equity,
        positions: item.positions,
        last_seen: new Date(item.lastSeen).toISOString()
      });
    }
  }

  return result;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    });
    return res.end();
  }

  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/health") {
    return sendJson(res, 200, {
      project: "NATHAN BI-DIRECTIONAL AI",
      backend: "online",
      mt5_connected: publicAccounts().length > 0
    });
  }

  if (req.method === "GET" && url.pathname === "/api/status") {
    const active = publicAccounts();

    return sendJson(res, 200, {
      connected: active.length > 0,
      accounts: active,
      trading_enabled: false,
      strategy: "NATHAN BI-DIRECTIONAL AI"
    });
  }

  if (req.method === "POST" &&
      url.pathname === "/api/mt5/heartbeat") {

    if (!authorized(req)) {
      return sendJson(res, 401, {
        ok: false,
        error: "Unauthorized bridge request"
      });
    }

    try {
      const data = await readJson(req);
      const login = cleanText(data.login, 40);

      if (!login) {
        return sendJson(res, 400, {
          ok: false,
          error: "Missing account login identifier"
        });
      }

      const balance = Number(data.balance);
      const equity = Number(data.equity);
      const positions = Number(data.positions);

      accounts.set(login, {
        server: cleanText(data.server, 80),
        currency: cleanText(data.currency, 12),
        balance: Number.isFinite(balance) ? balance : 0,
        equity: Number.isFinite(equity) ? equity : 0,
        positions: Number.isFinite(positions)
          ? Math.max(0, Math.floor(positions))
          : 0,
        lastSeen: Date.now()
      });

      return sendJson(res, 200, {
        ok: true,
        message: "MT5 heartbeat received"
      });

    } catch (error) {
      return sendJson(res, 400, {
        ok: false,
        error: error.message || "Bad request"
      });
    }
  }

  if (req.method === "GET" &&
      (url.pathname === "/" || url.pathname === "/index.html")) {

    fs.readFile(INDEX, (error, data) => {
      if (error) {
        console.error("Homepage error:", error);
        res.writeHead(500);
        return res.end("Homepage could not be loaded");
      }

      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache"
      });

      res.end(data);
    });

    return;
  }

  return sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(
    "NATHAN BI-DIRECTIONAL AI backend listening on port " + PORT
  );

  if (!BRIDGE_TOKEN) {
    console.warn(
      "MT5_BRIDGE_TOKEN is not set. MT5 heartbeat requests will be rejected."
    );
  }
});
