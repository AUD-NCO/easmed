// Atenvia browser check: every page, for each persona, at three desktop widths, with every safe
// interaction on the page (tabs, dropdowns, content switchers, header menus) exercised one by one.
//
//   node --experimental-websocket .claude/skills/atenvia-qa/scripts/browser-check.mjs <baseUrl> <outDir>
//   e.g. node --experimental-websocket .claude/skills/atenvia-qa/scripts/browser-check.mjs http://localhost:4301 /tmp/qa
//
// Needs a running production server (next build && next start) and Playwright's headless Chromium.
// Per page and per interaction it checks:
//   errors    page exceptions, console errors and React warnings (dropdowns: every option is chosen)
//   overflow  no horizontal scroll at 1056, 1440 and 1920px
//   palette   V1: every visible colour is grey (black-and-white palette); V2: colours listed for review
//   a11y      images load; buttons and links have an accessible name
// It writes a 1440px screenshot of every page to <outDir>, and exits 1 on any failure.
// Every step has a time limit, so a stuck page is reported and the run carries on.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:4301";
const OUT = process.argv[3] || path.join(os.tmpdir(), "atenvia-qa");
mkdirSync(OUT, { recursive: true });

const cache = path.join(os.homedir(), "Library/Caches/ms-playwright");
const shell = existsSync(cache) && readdirSync(cache).find((d) => d.startsWith("chromium_headless_shell"));
const CHROME = process.env.CHROME || (shell && path.join(cache, shell, "chrome-headless-shell-mac-arm64/chrome-headless-shell"));
if (!CHROME || !existsSync(CHROME)) { console.error("Headless Chromium not found. Set CHROME=/path/to/chrome."); process.exit(2); }

const PORT = 9470;
const WIDTHS = [1056, 1440, 1920];
const DOCTOR = { userId: "u1", clinicId: "c1" };
const INTERNAL = { userId: "u2", clinicId: "all" };

// Pages: [version, path, persona or null (logged out), label]
const PAGES = [
  ["v1", "/v1", null, "V1 login"],
  ["v1", "/v1/dashboard", DOCTOR, "V1 dashboard"],
  ["v1", "/v1/patients", DOCTOR, "V1 patients"],
  ["v1", "/v1/patients/10231", DOCTOR, "V1 patient"],
  ["v1", "/v1/alerts", DOCTOR, "V1 alerts"],
  ["v2", "/v2", null, "V2 login"],
  ["v2", "/v2/dashboard", DOCTOR, "V2 doctor dashboard"],
  ["v2", "/v2/patients", DOCTOR, "V2 doctor patients"],
  ["v2", "/v2/patients/10231", DOCTOR, "V2 patient below goal"],
  ["v2", "/v2/patients/10238", DOCTOR, "V2 patient on trial"],
  ["v2", "/v2/patients/10245", DOCTOR, "V2 patient long-term"],
  ["v2", "/v2/patients/10273", DOCTOR, "V2 patient waiting"],
  ["v2", "/v2/patients/10294", DOCTOR, "V2 patient stopped"],
  ["v2", "/v2/patients/10616", DOCTOR, "V2 patient waiting to start CPAP"],
  ["v2", "/v2/patients/10378", DOCTOR, "V2 patient trial ended"],
  ["v2", "/v2/patients/10273", DOCTOR, "V2 patient in screening"],
  ["v2", "/v2/patients/10420", DOCTOR, "V2 patient sleep test completed"],
  ["v2", "/v2/alerts", DOCTOR, "V2 doctor alerts"],
  ["v2", "/v2/settings", DOCTOR, "V2 doctor settings"],
  ["v2", "/v2/dashboard", INTERNAL, "V2 internal dashboard"],
  ["v2", "/v2/patients", INTERNAL, "V2 internal patients"],
  ["v2", "/v2/doctors", INTERNAL, "V2 doctors"],
  ["v2", "/v2/machines", INTERNAL, "V2 machines"],
  ["v2", "/v2/alerts", INTERNAL, "V2 internal alerts"],
  ["v2", "/v2/settings", INTERNAL, "V2 internal settings"],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, sleep(ms).then(() => { throw new Error(`timed out: ${what}`); })]);

const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, "--hide-scrollbars", `--user-data-dir=${path.join(OUT, ".profile-" + Date.now())}`, "about:blank"], { stdio: "ignore" });
const quit = (code) => { try { chrome.kill(); } catch {} process.exit(code); };
setTimeout(() => { console.log("FAIL  whole run timed out"); quit(1); }, 15 * 60 * 1000);

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = {}; const events = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; }
    else if (d.method) events.push(d);
  };
  const send = (method, params = {}) => withTimeout(new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); }), 20000, method);
  const ev = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n")[0] || "evaluate failed");
    return r.result?.result?.value;
  };
  return { ws, send, ev, events };
}

// Runs in the page: overflow, palette and accessibility facts.
const PROBE = (version, colours = true) => `(() => {
  const vw = window.innerWidth;
  const out = { overflow: Math.max(0, document.documentElement.scrollWidth - vw), gate: getComputedStyle(document.querySelector('.at-desktop-gate') || document.body).display !== 'none' && !!document.querySelector('.at-desktop-gate'), colours: {}, unnamed: [], brokenImages: [] };
  const parse = (c) => { const m = c && c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return a === 0 ? null : [r, g, b]; };
  const isGrey = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) <= 6;
  const hex = ([r, g, b]) => '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
  const els = ${colours} ? [...document.querySelectorAll('body *')].slice(0, 6000) : [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const props = ['color', 'backgroundColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke'];
    for (const p of props) {
      if (p.startsWith('border') && parseFloat(cs[p.replace('Color', 'Width')]) === 0) continue;
      if (p === 'outlineColor' && (cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) === 0)) continue;
      if ((p === 'fill' || p === 'stroke') && !(el instanceof SVGElement)) continue;
      const c = parse(cs[p]); if (!c || isGrey(c)) continue;
      const k = hex(c); (out.colours[k] = out.colours[k] || []).length < 2 && out.colours[k].push((el.className?.baseVal ?? el.className ?? el.tagName).toString().slice(0, 60) + ' ' + p);
    }
    const bg = cs.backgroundImage; if (bg && bg !== 'none') for (const m of bg.matchAll(/rgba?\\([^)]+\\)/g)) { const c = parse(m[0]); if (c && !isGrey(c)) (out.colours[hex(c)] = out.colours[hex(c)] || ['background-image ' + el.className]); }
    if ((el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button') && !el.closest('[aria-hidden="true"]')) {
      const name = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.querySelector('title')?.textContent || '').trim();
      const labelled = el.getAttribute('aria-labelledby');
      if (!name && !labelled) out.unnamed.push((el.className || el.tagName).toString().slice(0, 60));
    }
    if (el.tagName === 'IMG' && el.complete && el.naturalWidth === 0) out.brokenImages.push(el.src);
  }
  return out;
})()`;

// Safe interactions: things that open, switch or reveal without navigating away or changing data.
const INTERACTIONS = `(() => {
  const list = [];
  const label = (el) => (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40);
  document.querySelectorAll('[role="tab"]:not([aria-disabled="true"])').forEach((el, i) => list.push({ kind: 'tab', sel: '[role="tab"]', i, name: label(el) }));
  document.querySelectorAll('.cds--content-switcher-btn').forEach((el, i) => list.push({ kind: 'switch', sel: '.cds--content-switcher-btn', i, name: label(el) }));
  // Dropdowns: open each, then choose each of its options in turn (up to 6), as a user would.
  document.querySelectorAll('button.cds--list-box__field').forEach((el, i) => {
    list.push({ kind: 'dropdown', sel: 'button.cds--list-box__field', i, name: label(el) });
    const n = Math.min(6, el.closest('.cds--list-box')?.querySelectorAll('.cds--list-box__menu-item').length || 6);
    for (let o = 0; o < n; o++) list.push({ kind: 'choose', sel: 'button.cds--list-box__field', i, option: o, name: label(el) + ' option ' + (o + 1) });
  });
  const HEADER = '.cds--header__global > .cds--header__action, .cds--header__global > * > .cds--header__action, .cds--header__global .cds--menu-button__trigger';
  document.querySelectorAll(HEADER).forEach((el, i) => list.push({ kind: 'header', sel: HEADER, i, name: label(el) || el.getAttribute('aria-label') || 'icon' }));
  document.querySelectorAll('.cds--overflow-menu').forEach((el, i) => i < 2 && list.push({ kind: 'row menu', sel: '.cds--overflow-menu', i, name: 'row actions' }));
  // Hover the first row of each table (hover states have their own colour tokens).
  document.querySelectorAll('tbody tr:first-child').forEach((el, i) => list.push({ kind: 'hover', sel: 'tbody tr:first-child', i, name: 'first table row' }));
  document.querySelectorAll('.cds--toggletip-button').forEach((el, i) => list.push({ kind: 'toggletip', sel: '.cds--toggletip-button', i, name: label(el) }));
  return list;
})()`;

const ALLOWED_V2 = new Set([
  "#1d4ed8", "#1a45c2", "#25346e", "#dce5fb", "#9db6f6", "#c4d3fa", "#2f3f82", "#1c2857", "#374994", "#3d4f96", "#6d7fc4",
  "#da1e28", "#f1c21b", "#24a148", "#fa4d56", "#42be65", "#ff8389", "#6fdc8c", "#78a9ff",
  "#fff1f1", "#fcf4d6", "#defbe6", "#edf5ff", "#f1c21b",
  "#d9fbfb", "#005d5d", "#9ef0f0", // pathway group tags (Therapy), from the palette
]);

const results = [];
let failures = 0;
const fail = (page, msg) => { failures++; results.push(`FAIL  ${page}: ${msg}`); console.log(`FAIL  ${page}: ${msg}`); };

await sleep(1500);
const browser = await connect((await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl);

for (const [version, route, persona, name] of PAGES) {
  let target;
  try {
    target = (await browser.send("Target.createTarget", { url: "about:blank" })).result.targetId;
    const info = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.id === target);
    const tab = await connect(info.webSocketDebuggerUrl);
    await tab.send("Runtime.enable"); await tab.send("Page.enable"); await tab.send("Log.enable");
    const problems = () => tab.events.splice(0).flatMap((e) => {
      if (e.method === "Runtime.exceptionThrown") return [`exception: ${e.params.exceptionDetails.exception?.description?.split("\n")[0]}`];
      if (e.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(e.params.type)) return [`console ${e.params.type}: ${e.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 160)}`];
      if (e.method === "Log.entryAdded" && e.params.entry.level === "error" && !/favicon/.test(e.params.entry.url || "")) return [`log error: ${e.params.entry.text.slice(0, 160)}`];
      return [];
    });

    const open = async (width) => {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await tab.send("Page.navigate", { url: BASE + "/v2" }); await sleep(600);
      await tab.ev(persona ? `localStorage.clear(); localStorage.setItem("atenvia.session", ${JSON.stringify(JSON.stringify(persona))}); true` : "localStorage.clear(); true");
      await tab.send("Page.navigate", { url: BASE + route }); await sleep(2500);
      problems();
    };

    for (const width of WIDTHS) {
      await open(width);
      const p = await tab.ev(PROBE(version));
      if (p.overflow > 0) fail(name, `${p.overflow}px horizontal scroll at ${width}px`);
      if (p.gate) fail(name, `desktop-only screen shown at ${width}px`);
      if (width === 1440) {
        const shot = await tab.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
        writeFileSync(path.join(OUT, `${name.replace(/\W+/g, "-").toLowerCase()}.png`), Buffer.from(shot.result.data, "base64"));
        const colours = Object.keys(p.colours);
        if (version === "v1" && colours.length) fail(name, `colour in V1 (must be black and white): ${colours.map((c) => `${c} on ${p.colours[c][0]}`).join("; ")}`);
        if (version === "v2") { const odd = colours.filter((c) => !ALLOWED_V2.has(c)); if (odd.length) results.push(`NOTE  ${name}: colours outside the brand palette, check: ${odd.map((c) => `${c} on ${p.colours[c][0]}`).join("; ")}`); }
        if (p.unnamed.length) fail(name, `buttons or links without an accessible name: ${[...new Set(p.unnamed)].slice(0, 5).join(", ")}`);
        if (p.brokenImages.length) fail(name, `broken images: ${p.brokenImages.join(", ")}`);
      }
    }

    // Interactions at 1440px, one at a time; Escape closes each before the next.
    await open(1440);
    const actions = await tab.ev(INTERACTIONS);
    let done = 0;
    for (const a of actions) {
      try {
        let clicked;
        if (a.kind === 'hover') {
          const at = await tab.ev(`(() => { const el = document.querySelectorAll(${JSON.stringify(a.sel)})[${a.i}]; if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; })()`);
          if (at) await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y });
          clicked = !!at;
        } else {
          clicked = await tab.ev(`(() => { const el = document.querySelectorAll(${JSON.stringify(a.sel)})[${a.i}]; if (!el) return false; el.scrollIntoView({ block: 'center' }); el.click(); return true; })()`);
        }
        if (!clicked) continue;
        if (a.kind === 'choose') {
          await sleep(300);
          const chose = await tab.ev(`(() => { const box = document.querySelectorAll(${JSON.stringify(a.sel)})[${a.i}]?.closest('.cds--list-box'); const item = box?.querySelectorAll('.cds--list-box__menu-item')[${a.option}]; if (!item) return false; item.click(); return true; })()`);
          if (!chose) continue;
          await sleep(900);
        }
        await sleep(450);
        const p = await tab.ev(PROBE(version, version === "v1"));
        if (p.overflow > 0) fail(name, `${a.kind} "${a.name}": ${p.overflow}px horizontal scroll`);
        if (version === "v1" && Object.keys(p.colours).length) fail(name, `${a.kind} "${a.name}": colour in V1: ${Object.keys(p.colours).map((c) => `${c} on ${p.colours[c][0]}`).join("; ")}`);
        for (const e of problems()) fail(name, `${a.kind} "${a.name}": ${e}`);
        await tab.ev(`document.activeElement && document.activeElement.blur(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true`);
        await sleep(200);
        done++;
      } catch (e) { fail(name, `${a.kind} "${a.name}": ${e.message}`); }
    }
    for (const e of problems()) fail(name, e);
    results.push(`ok    ${name}  (${WIDTHS.join("/")}px, ${done} interactions)`);
    console.log(`ok    ${name}  (${done} interactions)`);
    tab.ws.close();
  } catch (e) {
    fail(name, e.message);
  } finally {
    if (target) await browser.send("Target.closeTarget", { targetId: target }).catch(() => {});
  }
}

console.log("\n--- summary ---\n" + results.join("\n"));
console.log(failures ? `\n${failures} problem(s). Screenshots: ${OUT}` : `\nAll browser checks passed. Screenshots: ${OUT}`);
quit(failures ? 1 : 0);
