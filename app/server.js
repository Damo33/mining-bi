const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = __dirname;
const storage = path.join(root, "data");
const importsFile = path.join(storage, "imports.json");
const portIndex = process.argv.indexOf("--port");
const port = Number(portIndex >= 0 ? process.argv[portIndex + 1] : process.env.PORT || 4173);

function ensureStorage() {
  fs.mkdirSync(storage, { recursive: true });
}

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

function readImports() {
  try {
    const data = JSON.parse(fs.readFileSync(importsFile, "utf8"));
    return Array.isArray(data.rows) ? data.rows : [];
  } catch {
    return [];
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 5_000_000) reject(new Error("Fichier trop volumineux (limite 5 Mo)."));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("Corps JSON invalide.")); }
    });
    req.on("error", reject);
  });
}

function handleApi(req, res, pathname) {
  if (pathname === "/api/health" && req.method === "GET") {
    return send(res, 200, { status: "ok", name: "Mining BI" });
  }
  if (pathname === "/api/v1/dashboard" && req.method === "GET") {
    const rows = readImports();
    return send(res, 200, { source: rows.length ? "import" : "demo", rows, updatedAt: rows.length ? fs.statSync(importsFile).mtime.toISOString() : null });
  }
  if (pathname === "/api/v1/import" && req.method === "POST") {
    return readBody(req).then(({ rows }) => {
      if (!Array.isArray(rows) || rows.length < 1 || rows.length > 10000) return send(res, 400, { error: "Envoyez un tableau rows de 1 à 10 000 lignes." });
      const required = ["date", "site", "production_t", "transported_t", "revenue_usd", "opex_usd"];
      const valid = rows.every((row) => required.every((key) => row && row[key] !== undefined && row[key] !== "") && ["production_t", "transported_t", "revenue_usd", "opex_usd"].every((key) => Number.isFinite(Number(row[key]))));
      if (!valid) return send(res, 400, { error: `Chaque ligne doit inclure : ${required.join(", ")}.` });
      ensureStorage();
      fs.writeFileSync(importsFile, JSON.stringify({ rows, importedAt: new Date().toISOString() }, null, 2));
      return send(res, 200, { ok: true, count: rows.length });
    }).catch((error) => send(res, 400, { error: error.message }));
  }
  if (pathname === "/api/v1/import" && req.method === "DELETE") {
    if (fs.existsSync(importsFile)) fs.unlinkSync(importsFile);
    return send(res, 200, { ok: true, source: "demo" });
  }
  return send(res, 404, { error: "Route inconnue." });
}

function update() {
  try {
    const cwd = path.join(root, "..");
    const remotes = execFileSync("git", ["remote"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split(/\r?\n/).filter(Boolean);
    if (!remotes.length) {
      console.log("Aucun dépôt distant configuré. Les sources locales sont prêtes; aucun téléchargement n'a été effectué.");
      return;
    }
    execFileSync("git", ["pull", "--ff-only"], { cwd: path.join(root, ".."), stdio: "inherit" });
    console.log("Sources mises à jour depuis le dépôt configuré.");
  } catch (error) {
    console.error("Échec de la mise à jour :", error.message);
    process.exitCode = 1;
  }
}

if (process.argv.includes("--install")) {
  ensureStorage();
  fs.writeFileSync(path.join(storage, "installed.json"), JSON.stringify({ installedAt: new Date().toISOString() }, null, 2));
  console.log("Installation terminée. Aucun paquet externe n'est requis.");
} else if (process.argv.includes("--reset")) {
  if (fs.existsSync(importsFile)) fs.unlinkSync(importsFile);
  const marker = path.join(storage, "installed.json");
  if (fs.existsSync(marker)) fs.unlinkSync(marker);
  console.log("Réinitialisation terminée. Les imports ont été effacés; les données de démonstration restent disponibles.");
} else if (process.argv.includes("--update")) {
  update();
} else if (process.argv.includes("--check")) {
  console.log(`Node.js ${process.versions.node} prêt.`);
} else {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
    if (url.pathname.startsWith("/api/")) return handleApi(req, res, url.pathname);
    const requested = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
    const target = path.resolve(root, `.${requested}`);
    if (!target.startsWith(root + path.sep)) return send(res, 403, { error: "Accès refusé." });
    if (target.startsWith(storage + path.sep)) return send(res, 404, "Fichier introuvable.", "text/plain; charset=utf-8");
    fs.readFile(target, (error, content) => {
      if (error) return send(res, 404, "Fichier introuvable.", "text/plain; charset=utf-8");
      const ext = path.extname(target).toLowerCase();
      const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml" };
      send(res, 200, content, types[ext] || "application/octet-stream");
    });
  });
  server.listen(port, "127.0.0.1", () => console.log(`Mining BI disponible : http://127.0.0.1:${port}`));
}
