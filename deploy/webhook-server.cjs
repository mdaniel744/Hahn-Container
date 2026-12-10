// Minimal GitHub deploy-hook listener (from the mietboxs template): verifies the HMAC signature over the
// raw body, confirms the push targeted DEPLOY_BRANCH, then shells out to deploy.sh. No third-party deps.
const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const path = require("node:path");

// The secret lives outside the repo (WEBHOOK_ENV_FILE, default /root/.config/hahn-container/webhook.env)
// so it never ends up in git or in pm2's saved process list.
const ENV_FILE = process.env.WEBHOOK_ENV_FILE || "/root/.config/hahn-container/webhook.env";
function fromEnvFile(name) {
  try {
    const line = fs.readFileSync(ENV_FILE, "utf8").split(/\r?\n/).find((l) => l.startsWith(name + "="));
    return line ? line.slice(name.length + 1).trim().replace(/^["']|["']$/g, "") : undefined;
  } catch {
    return undefined;
  }
}

const PORT = Number(process.env.PORT || process.env.WEBHOOK_PORT || 9010);
const SECRET = process.env.WEBHOOK_SECRET || fromEnvFile("WEBHOOK_SECRET");
const DEPLOY_PATH = process.env.DEPLOY_PATH || path.join(__dirname, "..");
const BRANCH = process.env.DEPLOY_BRANCH || "main";
const MAX_BODY = 5 * 1024 * 1024;

if (!SECRET) {
  console.error("WEBHOOK_SECRET is not set (env or " + ENV_FILE + "). Refusing to start.");
  process.exit(1);
}

function verifySignature(payload, signatureHeader) {
  if (typeof signatureHeader !== "string" || !signatureHeader.startsWith("sha256=")) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", SECRET).update(payload).digest("hex"), "utf8");
  const provided = Buffer.from(signatureHeader.slice("sha256=".length), "utf8");
  return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
}

let running = false;
function runDeploy() {
  if (running) {
    console.log("[deploy] already running; deploy.sh's lock will skip overlapping runs");
  }
  running = true;
  const deploy = spawn("bash", [path.join(DEPLOY_PATH, "deploy", "deploy.sh")], {
    cwd: DEPLOY_PATH,
    env: { ...process.env, DEPLOY_BRANCH: BRANCH },
  });
  deploy.stdout.on("data", (d) => process.stdout.write(`[deploy] ${d}`));
  deploy.stderr.on("data", (d) => process.stderr.write(`[deploy] ${d}`));
  deploy.on("close", (code) => {
    running = false;
    console.log(`[deploy] finished with exit code ${code}`);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== "POST" || req.url.split("?")[0] !== "/deploy-hook") {
    res.writeHead(404).end("Not found");
    return;
  }
  // Keep the raw bytes: the HMAC is computed over them, and multi-byte characters can split across chunks.
  const chunks = [];
  let size = 0;
  req.on("data", (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY) {
      res.writeHead(413).end("Payload too large");
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });
  req.on("end", () => {
    if (res.writableEnded) return;
    const body = Buffer.concat(chunks);
    if (!verifySignature(body, req.headers["x-hub-signature-256"])) {
      console.warn("Rejected webhook: bad signature");
      res.writeHead(401).end("Invalid signature");
      return;
    }
    if (req.headers["x-github-event"] === "ping") {
      res.writeHead(200).end("pong");
      return;
    }
    let payload;
    try {
      payload = JSON.parse(body.toString("utf8"));
    } catch {
      res.writeHead(400).end("Invalid JSON");
      return;
    }
    if (payload.ref !== `refs/heads/${BRANCH}`) {
      res.writeHead(200).end(`Ignored (not ${BRANCH})`);
      return;
    }
    console.log(`Deploy hook accepted for ${payload.after} by ${payload.pusher?.name || "unknown"}`);
    res.writeHead(202).end("Deploy triggered");
    runDeploy();
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`hahn-container webhook listener on 127.0.0.1:${PORT}`);
});
