// Stale-shell simulation (2026-12-23 fix, acceptance for the two-layer
// repair). Companion to simulate-deploy-stranding.mjs (the 2026-12-18
// network-first acceptance). Three phases against real browser profiles:
//
//   Phase 1 (SW offline fallback): install build A's service worker from a
//   live server, then take the network away entirely and navigate. The
//   fixed worker must answer /offline — never the precached page shell
//   (the pre-fix worker served the shell here, stranding the visitor on
//   dead hashed assets).
//
//   Phase 2 (self-heal): a FRESH profile (no service worker at all — the
//   HTTP-cache / in-app-browser path) is served build A's shell HTML while
//   the "deployment" behind it is build B: A's hashed CSS 404s, so A's
//   shell renders unstyled, and its inline heal script must reload once
//   with the __shell_css_heal bust parameter and land styled on B.
//
//   Phase 3 (cold load): build B alone, fresh profile — styled on first
//   load, no heal navigation (the heal must not fire on a healthy shell).
//
// Usage (builds are `npm run build:worker` client outputs):
//   node scripts/simulate-stale-shell.mjs \
//     --shell-build=/path/to/buildA --live-build=/path/to/buildB \
//     --expect-shell-bg="rgb(247, 241, 222)" --expect-live-bg="rgb(255, 217, 226)" \
//     [--profile-dir=/tmp/stale-shell-profiles] [--port=8798] \
//     [--screenshot-dir=/tmp/stale-shell-shots]
//
// Browser driver: playwright-core if installed in app/node_modules, else
// the repo's v2/node_modules (no new dependency); Chrome/Chromium from
// $CHROME_PATH or /usr/bin/google-chrome|chromium. Exit 1 on any failed
// expectation; every phase prints its readings.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value] = arg.replace(/^--/, "").split("=");
    return [key, value ?? "true"];
  }),
);
const shellDir = args["shell-build"];
const liveDir = args["live-build"];
const expectShellBg = args["expect-shell-bg"];
const expectLiveBg = args["expect-live-bg"];
const port = Number(args.port ?? 8798);
const profileDir = args["profile-dir"] ?? "/tmp/stale-shell-profiles";
const shotDir = args["screenshot-dir"];
if (!shellDir || !liveDir || !expectShellBg || !expectLiveBg) {
  console.error(
    "required: --shell-build=<dir> --live-build=<dir> --expect-shell-bg=<rgb> --expect-live-bg=<rgb>",
  );
  process.exit(2);
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

function sendFile(res, file) {
  const ext = extname(file);
  const cache =
    file.endsWith("sw.js") || ext === ".html"
      ? "public, max-age=0, must-revalidate"
      : file.includes("/assets/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=3600";
  res.writeHead(200, { "Content-Type": MIME[ext] ?? "application/octet-stream", "Cache-Control": cache });
  res.end(readFileSync(file));
}

function resolveIn(dir, urlPath) {
  let file = normalize(join(dir, urlPath));
  if (!file.startsWith(normalize(dir))) return null;
  if (urlPath.endsWith("/")) file = join(file, "index.html");
  if (!existsSync(file) && existsSync(`${file}/index.html`)) file = join(file, "index.html");
  return existsSync(file) ? file : null;
}

/** Plain static server over one build directory (Workers Assets semantics). */
function serveDir(dir) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const file = resolveIn(dir, urlPath);
      if (!file) {
        res.writeHead(404).end("not found");
        return;
      }
      sendFile(res, file);
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

/**
 * Split server for phase 2: the FIRST document request is answered with
 * build A's shell HTML (the stale copy a cache or in-app browser held);
 * everything else — including the heal reload's document request — is
 * answered from build B's directory, where A's hashed assets 404.
 */
function serveSplit(shellIndexHtml) {
  return new Promise((resolve) => {
    let staleServed = false;
    const server = createServer((req, res) => {
      const url = new URL(req.url, "http://x");
      const urlPath = decodeURIComponent(url.pathname);
      const isDocument =
        req.headers.accept?.includes("text/html") && !urlPath.includes(".") ;
      if (isDocument && !staleServed && !url.search.includes("__shell_css_heal")) {
        staleServed = true;
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=0, must-revalidate",
        });
        res.end(shellIndexHtml);
        return;
      }
      if (urlPath === "/sw.js") {
        // No worker in this phase: the stale shell arrived without one
        // (HTTP cache / in-app browser), which is the case being simulated.
        res.writeHead(404).end("not found");
        return;
      }
      const file = resolveIn(liveDir, urlPath);
      if (!file) {
        res.writeHead(404).end("not found");
        return;
      }
      sendFile(res, file);
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

function closeServer(server) {
  return new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  });
}

async function loadPlaywrightCore() {
  const here = join(fileURLToPath(new URL(".", import.meta.url)), "..");
  const candidates = [
    join(here, "node_modules/playwright-core/index.mjs"),
    join(here, "../v2/node_modules/playwright-core/index.mjs"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return import(`file://${candidate}`);
  }
  throw new Error("playwright-core not found in app/node_modules or ../v2/node_modules");
}

const CHROME_CANDIDATES = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const executablePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!executablePath) throw new Error(`no Chrome/Chromium found (tried ${CHROME_CANDIDATES.join(", ")})`);

async function computed(page) {
  return page.evaluate(() => {
    const { document } = globalThis;
    const root = globalThis.getComputedStyle(document.documentElement);
    return {
      htmlBackground: root.backgroundColor,
      title: document.title,
      h1: document.querySelector("h1")?.textContent?.trim() ?? null,
      stylesheetCount: document.querySelectorAll('link[rel="stylesheet"]').length,
    };
  });
}

const failures = [];
const { chromium } = await loadPlaywrightCore();
if (shotDir) mkdirSync(shotDir, { recursive: true });
const base = `http://127.0.0.1:${port}`;

// ---------- Phase 1: SW navigation failure answers /offline only ----------
{
  const server = await serveDir(shellDir);
  const context = await chromium.launchPersistentContext(join(profileDir, "sw"), {
    executablePath,
    headless: true,
    args: ["--no-sandbox"],
    viewport: { width: 390, height: 844 },
  });
  const page = (await context.pages()[0]) ?? (await context.newPage());
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page
    .waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 20_000 })
    .catch(() => {});
  const installed = await computed(page);
  console.log(`phase1 install (build A live): ${JSON.stringify(installed)}`);
  if (installed.htmlBackground !== expectShellBg) {
    failures.push(`phase1 htmlBackground ${installed.htmlBackground} != ${expectShellBg} (build A not styled live)`);
  }
  // Network away entirely: every fetch the worker makes now rejects.
  await closeServer(server);
  await page.goto(`${base}/`, { waitUntil: "load" }).catch(() => {});
  await page.waitForTimeout(500);
  const offline = await computed(page).catch(() => null);
  console.log(`phase1 offline navigation: ${JSON.stringify(offline)}`);
  if (!offline || !(offline.h1 ?? "").includes("offline")) {
    failures.push(`phase1 expected the /offline page on network failure, got ${JSON.stringify(offline)}`);
  }
  if (shotDir) await page.screenshot({ path: join(shotDir, "phase1-offline-fallback.png") }).catch(() => {});
  await context.close();
}

// ---------- Phase 2: stale shell heals itself against the live build ----------
{
  const shellIndexHtml = readFileSync(join(shellDir, "index.html"), "utf8");
  const server = await serveSplit(shellIndexHtml);
  const context = await chromium.launchPersistentContext(join(profileDir, "heal"), {
    executablePath,
    headless: true,
    args: ["--no-sandbox"],
    viewport: { width: 390, height: 844 },
  });
  const page = (await context.pages()[0]) ?? (await context.newPage());
  const documentUrls = [];
  page.on("request", (request) => {
    if (request.resourceType() === "document") documentUrls.push(request.url());
  });
  await page.goto(`${base}/`, { waitUntil: "load" });
  // The heal reload is a location.replace from the load handler; give the
  // second document its own load cycle to settle.
  await page.waitForTimeout(1500);
  const healed = await computed(page);
  console.log(`phase2 documents: ${JSON.stringify(documentUrls)}`);
  console.log(`phase2 after stale shell: ${JSON.stringify(healed)}`);
  const healNavigations = documentUrls.filter((url) => url.includes("__shell_css_heal="));
  if (healNavigations.length !== 1) {
    failures.push(`phase2 expected exactly one heal navigation, saw ${healNavigations.length} (${documentUrls.join(", ")})`);
  }
  if (documentUrls.length !== 2) {
    failures.push(`phase2 expected exactly 2 document requests (stale + heal), saw ${documentUrls.length}`);
  }
  if (healed.htmlBackground !== expectLiveBg) {
    failures.push(`phase2 htmlBackground ${healed.htmlBackground} != ${expectLiveBg} (did not land styled on build B)`);
  }
  if (shotDir) await page.screenshot({ path: join(shotDir, "phase2-healed.png") });
  await context.close();
  await closeServer(server);
}

// ---------- Phase 3: cold load of the live build is styled, no heal ----------
{
  const server = await serveDir(liveDir);
  const context = await chromium.launchPersistentContext(join(profileDir, "cold"), {
    executablePath,
    headless: true,
    args: ["--no-sandbox"],
    viewport: { width: 390, height: 844 },
  });
  const page = (await context.pages()[0]) ?? (await context.newPage());
  const documentUrls = [];
  page.on("request", (request) => {
    if (request.resourceType() === "document") documentUrls.push(request.url());
  });
  await page.goto(`${base}/`, { waitUntil: "load" });
  await page.waitForTimeout(500);
  const cold = await computed(page);
  console.log(`phase3 cold load (build B): ${JSON.stringify(cold)}`);
  if (cold.htmlBackground !== expectLiveBg) {
    failures.push(`phase3 htmlBackground ${cold.htmlBackground} != ${expectLiveBg} (cold load not styled)`);
  }
  if (documentUrls.some((url) => url.includes("__shell_css_heal="))) {
    failures.push("phase3 heal fired on a healthy shell");
  }
  if (shotDir) await page.screenshot({ path: join(shotDir, "phase3-cold-styled.png") });
  await context.close();
  await closeServer(server);
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`SIMULATION FAIL: ${failure}`);
  process.exitCode = 1;
} else {
  console.log("SIMULATION PASS: /offline-only fallback, one-shot self-heal, clean cold load");
}
