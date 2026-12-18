// Deploy-stranding simulation (2026-12-18 repair, acceptance (d)).
//
// Serves build N (a built client directory) on a local origin, opens the
// site in a persistent browser profile so its service worker installs and
// activates, records computed styles, then swaps the SAME origin to build
// N+1 (whose CSS differs visibly) and opens the site again — no manual
// reload, no cache clearing. With network-first navigations the first load
// on N+1 must already be styled with N+1's CSS; a precache-first worker
// strands it on N's shell (hashed N assets no longer resolve).
//
// Usage (builds are plain `npm run build:worker` client outputs):
//   node scripts/simulate-deploy-stranding.mjs \
//     --from=/path/to/buildN --to=/path/to/buildNp1 \
//     --expect-from-bg="rgb(247, 241, 222)" --expect-to-bg="rgb(255, 217, 226)" \
//     [--profile=/tmp/sim-profile] [--port=8799] [--screenshot-dir=/tmp/sim-shots]
//     [--clear-http-cache=true]  cold-HTTP-cache variant (SW kept, HTTP cache cleared)
//
// Browser driver: playwright-core if installed in app/node_modules, else
// the repo's v2/node_modules (no new dependency); Chrome/Chromium from
// $CHROME_PATH or /usr/bin/google-chrome|chromium. Exit 1 when an expected
// background color does not match; always prints a recovery-navigation
// reading after the first N+1 load.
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
const fromDir = args.from;
const toDir = args.to;
const port = Number(args.port ?? 8799);
const profile = args.profile ?? "/tmp/simulate-deploy-profile";
const shotDir = args["screenshot-dir"];
if (!fromDir || !toDir) {
  console.error("required: --from=<buildN client dir> --to=<buildNp1 client dir>");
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

/** Static server mimicking Workers Assets caching: HTML/sw.js revalidate, hashed assets immutable. */
function serveDir(dir) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
      let file = normalize(join(dir, urlPath));
      if (!file.startsWith(normalize(dir))) {
        res.writeHead(403).end();
        return;
      }
      if (urlPath.endsWith("/")) file = join(file, "index.html");
      if (!existsSync(file) && existsSync(`${file}/index.html`)) file = join(file, "index.html");
      if (!existsSync(file)) {
        res.writeHead(404).end("not found");
        return;
      }
      const ext = extname(file);
      const cache =
        file.endsWith("sw.js") || ext === ".html"
          ? "public, max-age=0, must-revalidate"
          : urlPath.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "public, max-age=3600";
      res.writeHead(200, { "Content-Type": MIME[ext] ?? "application/octet-stream", "Cache-Control": cache });
      res.end(readFileSync(file));
    });
    server.listen(port, "127.0.0.1", () => resolve(server));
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
  throw new Error(
    "playwright-core not found in app/node_modules or ../v2/node_modules — install app deps or run from a checkout with v2 deps installed",
  );
}

const CHROME_CANDIDATES = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const executablePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!executablePath) throw new Error(`no Chrome/Chromium found (tried ${CHROME_CANDIDATES.join(", ")})`);

async function computed(page) {
  return page.evaluate(() => {
    const { document } = globalThis;
    const body = globalThis.getComputedStyle(document.body);
    const root = globalThis.getComputedStyle(document.documentElement);
    return {
      bodyFontFamily: body.fontFamily,
      // <html> carries the paper ground (shell.css: background: var(--sys-color-bg));
      // body itself is transparent over the body::before grain layer.
      htmlBackground: root.backgroundColor,
      rootBgVar: root.getPropertyValue("--sys-color-bg").trim(),
      stylesheetCount: document.querySelectorAll('link[rel="stylesheet"]').length,
      controller: navigator.serviceWorker?.controller ? "controlled" : "uncontrolled",
    };
  });
}

async function waitControlled(page) {
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 20_000 }).catch(() => {});
}

const failures = [];
const { chromium } = await loadPlaywrightCore();
const context = await chromium.launchPersistentContext(profile, {
  executablePath,
  headless: true,
  args: ["--no-sandbox"],
  viewport: { width: 390, height: 844 },
});
const page = await context.pages[0] ?? (await context.newPage());

let server = await serveDir(fromDir);
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
await waitControlled(page);
const phase1 = await computed(page);
console.log(`phase1 (build N): ${JSON.stringify(phase1)}`);
if (args["expect-from-bg"] && phase1.htmlBackground !== args["expect-from-bg"]) {
  failures.push(`phase1 htmlBackground ${phase1.htmlBackground} != expected ${args["expect-from-bg"]} (build N not styled)`);
}
if (shotDir) {
  mkdirSync(shotDir, { recursive: true });
  await page.screenshot({ path: join(shotDir, "phase1-buildN.png") });
}
if (args["clear-http-cache"] === "true") {
  // Cold HTTP cache (e.g. mobile Safari evicting immutable assets): the
  // service worker registration and Cache Storage survive, HTTP-cached
  // responses do not — the conditions under which a precache-first shell's
  // hashed assets 404 after a deploy.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  await cdp.detach();
  console.log("cleared HTTP cache between phases (SW registration kept)");
}
server.closeAllConnections();
await new Promise((resolve) => server.close(resolve));

// Same origin, same profile, new deployment in place of the old.
server = await serveDir(toDir);
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
const phase2 = await computed(page);
console.log(`phase2 (build N+1, first load): ${JSON.stringify(phase2)}`);
if (args["expect-to-bg"] && phase2.htmlBackground !== args["expect-to-bg"]) {
  failures.push(
    `phase2 htmlBackground ${phase2.htmlBackground} != expected ${args["expect-to-bg"]} (first deploy load stranded/unstyled)`,
  );
}
if (shotDir) await page.screenshot({ path: join(shotDir, "phase2-buildNp1-first.png") });

// Recovery reading: one more navigation under the (possibly updated) worker.
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
const phase3 = await computed(page);
console.log(`phase3 (build N+1, second navigation): ${JSON.stringify(phase3)}`);
if (shotDir) await page.screenshot({ path: join(shotDir, "phase3-buildNp1-second.png") });

server.closeAllConnections();
await new Promise((resolve) => server.close(resolve));
await context.close();

if (failures.length > 0) {
  for (const failure of failures) console.error(`SIMULATION FAIL: ${failure}`);
  process.exitCode = 1;
} else {
  console.log("SIMULATION PASS: first load on the new deployment is styled with the new build");
}
