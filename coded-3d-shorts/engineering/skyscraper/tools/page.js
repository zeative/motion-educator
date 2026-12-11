// Shared by snap.js and render.js: a tiny static server and a headless browser with the film page open.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };

export function serve() {
  const server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] ?? "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

export function chromePath() {
  for (const p of [process.env.CHROME, "/opt/pw-browsers/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/microsoft-edge"]) {
    if (p && fs.existsSync(p)) return p;
  }
  throw new Error("no Chrome or Edge found: set CHROME to its path");
}

export async function openFilm({ query = "", quiet = false } = {}) {
  const server = await serve();
  const browser = await puppeteer.launch({
    executablePath: chromePath(),
    headless: true,
    args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-gpu-sandbox"],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => { errors.push(e); console.error("PAGE ERROR:", e.stack || e.message); });
  page.on("console", (m) => { if (!quiet && (m.type() === "error" || m.type() === "warning")) console.error(`console.${m.type()}:`, m.text()); });
  const url = `http://127.0.0.1:${server.address().port}/index.html${query ? "?" + query : ""}`;
  await page.goto(url, { waitUntil: "load" });
  try {
    await page.waitForFunction("window.READY === true", { timeout: 60000 });
  } catch (e) {
    console.error("the film page never became ready");
    if (errors.length) console.error(errors.map((x) => x.stack).join("\n"));
    throw e;
  }
  const close = async () => { await browser.close(); server.close(); };
  return { page, browser, close, errors };
}

// Draw second t and return its PNG.
export async function frame(page, t, type = "png") {
  const b64 = await page.evaluate((t, type) => {
    window.renderOut(t);
    return document.getElementById("out").toDataURL(type === "png" ? "image/png" : "image/jpeg", 0.95).split(",")[1];
  }, t, type);
  return Buffer.from(b64, "base64");
}
