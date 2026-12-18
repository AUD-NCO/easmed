// Atenvia static audit: design-system and dead-code checks over the source, no browser needed.
// Run from the project root:  node .claude/skills/atenvia-qa/scripts/static-audit.mjs
// Exit code 1 if any check fails. Each check prints PASS or FAIL with file:line details.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SRC_DIRS = ["app", "components", "lib"];
const SCSS = "app/carbon.scss";
let failed = 0;

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const js = SRC_DIRS.flatMap(walk).filter((f) => /\.(js|jsx|mjs)$/.test(f));
const read = (f) => readFileSync(f, "utf8");
const scss = read(SCSS);
const lines = (text) => text.split("\n");

function report(name, problems, note = "") {
  if (problems.length === 0) console.log(`PASS  ${name}${note ? ` (${note})` : ""}`);
  else {
    failed++;
    console.log(`FAIL  ${name}`);
    for (const p of problems) console.log(`      ${p}`);
  }
}

// Strip // and /* */ comments so documentation doesn't count as code.
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

// 1. Colour values only inside the palette in app/carbon.scss.
{
  const problems = [];
  const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
  for (const f of js)
    lines(code(read(f))).forEach((l, i) => { if (COLOUR.test(l)) problems.push(`${f}:${i + 1}  ${l.trim().slice(0, 100)}`); });
  const start = scss.indexOf("$at-palette-brand: (");
  const end = scss.indexOf("@mixin at-palette");
  lines(code(scss)).forEach((l, i) => {
    const offset = lines(scss).slice(0, i).join("\n").length;
    if (COLOUR.test(l) && !(offset >= start && offset < end)) problems.push(`${SCSS}:${i + 1}  ${l.trim().slice(0, 100)}`);
  });
  report("Colour values only in the palette (app/carbon.scss)", problems);
}

// 2. Both palettes define the same tokens.
{
  const keys = (name) => {
    const s = scss.indexOf(`${name}: (`);
    const body = scss.slice(s, scss.indexOf(");", s));
    return [...body.matchAll(/^\s*([a-z0-9-]+):/gm)].map((m) => m[1]).filter((k) => k !== name.slice(1));
  };
  const a = keys("$at-palette-brand"), b = keys("$at-palette-mono");
  const problems = [
    ...a.filter((k) => !b.includes(k)).map((k) => `missing in mono palette: ${k}`),
    ...b.filter((k) => !a.includes(k)).map((k) => `missing in brand palette: ${k}`),
  ];
  report("Brand and mono palettes have the same tokens", problems, `${a.length} tokens`);
}

// 3. Every --at-* token used is defined.
{
  const defined = new Set([...scss.matchAll(/--at-([a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const palette = scss.slice(scss.indexOf("$at-palette-brand: ("), scss.indexOf("@mixin at-palette"));
  for (const m of palette.matchAll(/^\s*([a-z0-9-]+):\s*[^(\s]/gm)) defined.add(m[1]);
  const problems = [];
  for (const f of [...js, SCSS])
    lines(read(f)).forEach((l, i) => {
      for (const m of l.matchAll(/var\(--at-([a-z0-9-]+)/g)) if (!m[1].endsWith("-") && !defined.has(m[1])) problems.push(`${f}:${i + 1}  --at-${m[1]}`);
    });
  report("Every --at-* token used is defined", problems);
}

// 3b. Every colour-carrying Carbon theme token is driven by the palette. Carbon's Gray 10 and Gray 100
// themes ship blue, red, green and yellow tokens (links, focus, selection, status, hover states); any not
// mapped in app/carbon.scss would show Carbon's own colour (e.g. link-secondary, blue, on a hovered
// table row's link). Tokens for Carbon components the app doesn't use (syntax-, ai-, chat-) are skipped.
{
  const { g10, g100 } = await import(path.join(ROOT, "node_modules/@carbon/themes/lib/index.js"));
  const kebab = (k) => k.replace(/[A-Z0-9]+/g, (c) => "-" + c.toLowerCase()).replace(/-(\d)/g, "$1");
  const grey = (h) => { const m = String(h).match(/^#([0-9a-f]{6})/i); if (!m) return true; const n = parseInt(m[1], 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return Math.max(r, g, b) - Math.min(r, g, b) <= 6; };
  const block = (start) => { const i = scss.indexOf(start); return scss.slice(i, scss.indexOf(")))", i) > 0 && start.includes("g100") ? scss.indexOf(")))", i) : scss.indexOf("))\n", i)); };
  const mapped = (text) => new Set([...text.matchAll(/^\s*([a-z0-9-]+):\s*var\(--at-/gm)].map((m) => m[1]));
  const light = mapped(block("map.merge(themes.$g10"));
  const dark = mapped(block("map.merge(themes.$g100"));
  const skip = /^(syntax|ai|chat)-/;
  const problems = [
    ...Object.entries(g10).filter(([k, v]) => typeof v === "string" && !grey(v) && !skip.test(kebab(k)) && !light.has(kebab(k))).map(([k, v]) => `Gray 10 token not in the palette: ${kebab(k)} (${v})`),
  ];
  const darkUsed = ["interactive", "focus", "border-interactive", "link-primary", "link-primary-hover", "link-secondary", "link-visited", "icon-interactive", "background-brand", "highlight"];
  for (const k of darkUsed) if (!dark.has(k) && !new RegExp(`\\b${k}: var`).test(block("map.merge(themes.$g100"))) problems.push(`shell (Gray 100) token not in the palette: ${k}`);
  report("Every Carbon colour token comes from the palette", problems, `${light.size} light, ${dark.size} shell`);
}

// 4. No inline styles except the documented Patients column widths.
{
  const problems = [];
  for (const f of js)
    lines(read(f)).forEach((l, i) => {
      if (/style=\{\{/.test(l) && !/<col key=/.test(l)) problems.push(`${f}:${i + 1}  ${l.trim().slice(0, 100)}`);
    });
  report("No inline styles (one approved: table column widths)", problems);
}

// 5. Every at-* class used in code is defined in the stylesheet, and every defined class is used.
{
  const defined = new Set([...scss.matchAll(/\.(at-[a-z0-9-]+)/g)].map((m) => m[1]));
  const used = new Map();
  for (const f of js) {
    const text = read(f);
    for (const attr of text.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{[^}]*?"([^"]*)"[^}]*\})/g))
      for (const c of (attr[1] || attr[2] || attr[3] || "").split(/\s+/))
        if (c.startsWith("at-")) used.set(c.replace(/\$\{.*$/, ""), f);
    for (const m of text.matchAll(/"(at-[a-z0-9-]+)"/g)) used.set(m[1], f);
  }
  const prefixes = [...used.keys()].filter((c) => c.endsWith("-"));
  const missing = [...used].filter(([c]) => !c.endsWith("-") && !defined.has(c)).map(([c, f]) => `used, not defined: ${c}  (${f})`);
  const unused = [...defined]
    .filter((c) => !used.has(c) && !prefixes.some((p) => c.startsWith(p)) && !["at-v1", "at-shell", "at-light"].includes(c) && !js.some((f) => read(f).includes(c)))
    .map((c) => `defined, never used: .${c}`);
  report("at-* classes: all used ones defined, no unused ones", [...missing, ...unused], `${used.size} used, ${defined.size} defined`);
}

// 6. Carbon class overrides (.cds--*) each sit under an "Approved exception" or documented comment.
{
  const problems = [];
  const ls = lines(scss);
  ls.forEach((l, i) => {
    if (!/^\s*[^/]*\.cds--[a-z]/.test(l) || /^\s*\/\//.test(l)) return;
    const before = ls.slice(Math.max(0, i - 12), i).join("\n");
    if (!/Approved|approved|Carbon draws|Carbon's|Carbon has|V1 header search|stretches|Login|Some Carbon/.test(before)) problems.push(`${SCSS}:${i + 1}  ${l.trim().slice(0, 100)}`);
  });
  report("Carbon overrides are documented", problems);
}

// 7. Unused imports in each JS file.
{
  const problems = [];
  for (const f of js) {
    const text = read(f);
    const body = code(text).replace(/^import[\s\S]*?from\s+["'][^"']+["'];?/gm, "");
    for (const m of text.matchAll(/^import\s+([\s\S]*?)\s+from\s+["']([^"']+)["']/gm)) {
      const names = [];
      const spec = m[1];
      const def = spec.match(/^([A-Za-z_$][\w$]*)/);
      if (def && !spec.startsWith("{")) names.push(def[1]);
      const braces = spec.match(/\{([\s\S]*)\}/);
      if (braces) for (const part of braces[1].split(",")) { const n = part.trim().split(/\s+as\s+/).pop(); if (n) names.push(n); }
      const star = spec.match(/\*\s+as\s+(\w+)/);
      if (star) names.push(star[1]);
      for (const n of names) if (!new RegExp(`\\b${n.replace("$", "\\$")}\\b`).test(body)) problems.push(`${f}  ${n}  (from ${m[2]})`);
    }
  }
  report("No unused imports", problems, `${js.length} files`);
}

// 8. Every component and lib module is imported somewhere; every lib export is used.
{
  const problems = [];
  const scripts = walk("scripts").map(read).join("\n"); // scripts count as users too
  const all = js.map((f) => [f, read(f)]);
  for (const f of js.filter((f) => /^(components|lib)\//.test(f))) {
    const mod = "@/" + f.replace(/\.js$/, "");
    if (!all.some(([g, t]) => g !== f && (t.includes(`"${mod}"`) || t.includes(`'${mod}'`)))) problems.push(`never imported: ${f}`);
  }
  for (const f of js.filter((f) => f.startsWith("lib/"))) {
    const mod = "@/" + f.replace(/\.js$/, "");
    for (const m of read(f).matchAll(/^export\s+(?:async\s+)?(?:function|const|let)\s+([A-Za-z_$][\w$]*)/gm)) {
      const n = m[1];
      const usedElsewhere = new RegExp(`\\b${n}\\b`).test(scripts) || all.some(([g, t]) => g !== f && new RegExp(`\\b${n}\\b`).test(t));
      const usedInside = (read(f).match(new RegExp(`\\b${n}\\b`, "g")) || []).length > 1;
      if (!usedElsewhere && !usedInside) problems.push(`export never used: ${n}  (${f})`);
    }
  }
  report("No unused modules or exports", problems);
}

// 9. Assets and data files are referenced.
{
  const problems = [];
  const everything = [...js, "next.config.mjs", "scripts/generate-mock-data.mjs"].filter(existsSync).map(read).join("\n");
  for (const f of readdirSync("public")) if (!f.startsWith(".") && !everything.includes(`/${f}`)) problems.push(`public/${f} never referenced`);
  for (const f of readdirSync("data")) if (!everything.includes(`data/${f}`) && !everything.includes(`/${f}`)) problems.push(`data/${f} never referenced`);
  report("Every public asset and data file is used", problems);
}

// 10. Leftovers: console.log, debugger, TODO, placeholder text.
{
  const problems = [];
  for (const f of js)
    lines(read(f)).forEach((l, i) => {
      if (/console\.(log|debug)|\bdebugger\b|TODO|FIXME|lorem ipsum/i.test(l)) problems.push(`${f}:${i + 1}  ${l.trim().slice(0, 100)}`);
    });
  report("No debug leftovers or placeholder text", problems);
}

// 11. Wording rule: nothing in the source describes V1 negatively.
{
  const problems = [];
  const BAD = /kill time|shitty|bad design|poor design|illiterate|throwaway|filler/i;
  for (const f of [...js, SCSS, "README.md"].filter(existsSync))
    lines(read(f)).forEach((l, i) => { if (BAD.test(l)) problems.push(`${f}:${i + 1}`); });
  report("No negative framing of V1", problems);
}

console.log(failed ? `\n${failed} check(s) failed` : "\nAll static checks passed");
process.exit(failed ? 1 : 0);
