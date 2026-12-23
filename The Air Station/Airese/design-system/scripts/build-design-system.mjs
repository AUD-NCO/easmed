/**
 * Builds the public design system from the source, so it never drifts from the code:
 * colours, type, spacing, corners and motion are read from design-system/theme; icons from Icon.tsx;
 * each component's description from its doc comment, and where it's used from the prototype's screens.
 * Brand assets (logo, app icon, illustrations) are read from prototype/assets.
 *
 * Screens and store images are committed in design-system/screens and store (capture-images.py makes them).
 * The live components are the prototype's, built by prototype/scripts/build-storybook.mjs.
 *
 *   npm run design-system (from Airese/)  →  preview-dist/design-system/index.html (+ img/, screens/, store/, storybook.js)
 *
 * Published to GitHub Pages with the prototypes:
 * https://aud-nco.github.io/easmed/the-air-station/airese/design-system/
 * Also refreshes design-system/img/ (logos on a Midnight tile) and design-system/swatches/ (one SVG per
 * colour token, loudness step and gradient, written from tokens.ts) used by design-system/README.md.
 */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';

// Paths are relative to Airese/, which holds design-system/ and prototype/.
const root = decodeURIComponent(new URL('../..', import.meta.url).pathname);
const APP = 'prototype';
const out = join(root, 'preview-dist/design-system');
const REPO = 'https://github.com/AUD-NCO/easmed/blob/main/The%20Air%20Station/Airese';
const read = (p) => readFileSync(join(root, p), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- Read the source ----------

const tokens = read('design-system/theme/tokens.ts');
const block = (name) => tokens.match(new RegExp(`(?:const|export const) ${name} = \\{([\\s\\S]*?)\\n\\}`))[1];

// Palette: name: '#hex', // what it's for
// Token comments carry history and asides; the page shows only the first plain clause.
const clean = (note = '') => note.split(/ \(|\. |; |: (?=[A-Z])/)[0].trim();
const palette = [...block('palette').matchAll(/(\w+): '(#[0-9A-Fa-f]{6})', \/\/ (.*)/g)].map(([, name, hex, note]) => ({ name, hex, note: clean(note) }));
const hexOf = Object.fromEntries(palette.map((p) => [p.name, p.hex]));

// Roles and other colours: name: palette.x | alpha(palette.x, 0.16) | 'literal', // note
const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${a})`;
const colorLines = [...block('colors').matchAll(/^\s+(\w+): (palette\.\w+|alpha\(palette\.\w+, [\d.]+\)|'[^']+'),?(?: \/\/ (.*))?$/gm)].map(([, name, v, note]) => {
  const tint = v.match(/^alpha\(palette\.(\w+), ([\d.]+)\)$/);
  return {
    name,
    value: tint ? rgba(hexOf[tint[1]], tint[2]) : v.startsWith('palette.') ? hexOf[v.slice(8)] : v.slice(1, -1),
    ref: tint ? `${tint[1]} at ${Math.round(Number(tint[2]) * 100)}%` : v.startsWith('palette.') ? v.slice(8) : null,
    note: clean(note ?? ''),
  };
});
const loudness = [...tokens.matchAll(/export const loudness = \{([^}]*)\}/g)][0][1].split(',').map((s) => s.trim()).filter(Boolean).map((s) => s.match(/(\w+): (palette\.\w+|'#\w+')/)).map(([, n, v]) => ({ name: n, hex: v.startsWith('palette.') ? hexOf[v.slice(8)] : v.slice(1, -1) }));
const gradients = [...block('gradients').matchAll(/(\w+): \[([\s\S]*?)\]/g)].map(([, name, body]) => ({
  name,
  stops: [...body.matchAll(/offset: ([\d.]+), color: (palette\.\w+|'#\w+')/g)].map(([, o, c]) => ({ offset: Number(o), color: c.startsWith('palette.') ? hexOf[c.slice(8)] : c.slice(1, -1) })),
}));
const numbers = (name) => [...block(name).matchAll(/(\w+): (\d+),(?: \/\/ (.*))?/g)].map(([, n, v, note]) => ({ name: n, value: Number(v), note: clean(note ?? '') }));
const space = numbers('space');
const radius = numbers('radius');
const typeScale = [...tokens.matchAll(/^\s+(\w+): \{ \.\.\.font\('(\w+)', '(\d+)'\), fontSize: (\d+), lineHeight: (\d+) \},? \/\/ (.*)$/gm)].map(([, name, family, weight, size, lh, note]) => ({
  name,
  family,
  weight: Number(weight),
  size: Number(size),
  lh: Number(lh),
  note: clean(note),
}));

const motionSrc = read('design-system/theme/motion.ts');
const preset = (name) => {
  const b = motionSrc.match(new RegExp(`${name}: \\{([\\s\\S]*?)\\n  \\}`))[1];
  const curve = (k) => b.match(new RegExp(`${k}: Easing\\.bezier\\(([^)]*)\\)`))[1];
  return { name, duration: Number(b.match(/duration: (\d+)/)[1]), easeOut: curve('easeOut'), easeIn: curve('easeIn'), easeInOut: curve('easeInOut') };
};
const presets = [preset('slow'), preset('fast')];
const ambient = Number(motionSrc.match(/ambient: \{ duration: (\d+)/)[1]);
const attention = motionSrc.match(/attention: \{ duration: (\d+), rest: (\d+)/);
const stagger = Number(motionSrc.match(/stagger: (\d+)/)[1]);
const hold = Number(motionSrc.match(/hold: (\d+)/)[1]);

const iconSrc = read('design-system/components/Icon.tsx');
const icons = [...iconSrc.matchAll(/^\s+(\w+): '([Mm][^']+)'/gm)].map(([, name, d]) => ({ name, d }));
// Health Icons (48 × 48 grid, one or more paths each) for what Material doesn't have
const healthIcons = [...iconSrc.matchAll(/^\s+(\w+): \[(.+)\],$/gm)].map(([, name, body]) => ({
  name,
  paths: [...body.matchAll(/(\{ d: )?'([^']+)'(, evenodd: true \})?/g)].map(([, , d, evenodd]) => ({ d, evenodd: !!evenodd })),
}));

// Components: first doc comment, exports, and the screens that render them.
const files = [];
const walk = (d) => readdirSync(join(root, d)).forEach((f) => (statSync(join(root, d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx?$/.test(f) && files.push(join(d, f))));
['design-system/components', `${APP}/src`, `${APP}/preview`].forEach(walk);
const sources = Object.fromEntries(files.map((f) => [f, read(f)]));
const docOf = (src, name) => {
  // The doc comment right above the export, else the file's first one.
  const at = src.search(new RegExp(`export (?:function|const) ${name}\\b`));
  const before = at > 0 ? src.slice(0, at) : src;
  const docs = [...before.matchAll(/\/\*\*([\s\S]*?)\*\//g)];
  const raw = docs.length ? docs[docs.length - 1][1] : '';
  // For the page: the first paragraph only, without notes meant for developers
  // (PRD references, "after the reference", Prototype / Engineering / Direction notes).
  return raw
    .split('\n')
    .map((l) => l.replace(/^\s*\*\s?/, ''))
    .join('\n')
    .trim()
    .split(/\n\s*\n/)[0]
    .replace(/\s*\((?:PRD|after the reference|see )[^)]*\)/gi, '')
    .split('\n')
    .filter((l) => !/^(Prototype|Engineering|Direction|BROWSER PREVIEW|Source:)/i.test(l.trim()))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
};
const usedIn = (name) =>
  [
    ...new Set(
      Object.entries(sources)
        .filter(([f, s]) => !f.endsWith(`/${name}.tsx`) && new RegExp(`<${name}[\\s/>]`).test(s))
        .map(([f]) => basename(f).replace(/\.tsx?$/, '').replace(/Screen$/, '').replace(/^_layout.*/, 'Root layout').replace(/^index$/, 'Preview')),
    ),
  ];

// One line per component for the page (plain, short). Code doc comments stay for developers.
const BLURB = {
  "AppText": "The only text component. Applies a type style and colour; scales to 200%.",
  "Icon": "A Material Symbol by name, size and colour token; a Health Icon where Material has none.",
  "Logo": "The stacked Snoraire logo.",
  "PageTitle": "Large title for a tab's page, the same on every tab, with a control on the right (Home: avatar; Reports: calendar).",
  "PromptLayout": "Full-screen prompt: a 200 pt graphic, then headline, reason, an optional how-to-fix line with a Lamp lightbulb, one button. Skip or × top right. PromptBody is the same content inside a page with its own header.",
  "DetailPage": "Page template: back button (or none on a tab page), large title, subtitle with an optional tag, top-right control, sticky compact title on scroll, optional sticky footer.",
  "AmbientGradient": "The splash blues with two faint glows drifting across. Static with Reduce Motion.",
  "TabBar": "Floating two-tab bar for web and the preview. Native builds use the system tab bar.",
  "Button": "Pill button, 48 pt. Primary: Breath fill. Quiet: text only. Mini: a small Midnight pill for banners and cards.",
  "IconButton": "Round 56 pt Breath button with an icon. Needs an accessibility label.",
  "InfoButton": "The (i) that opens an explanation.",
  "Avatar": "44 pt glassy circle with initials, or a person icon. Opens Profile. Exports titleControl, the look shared with the Reports calendar button.",
  "InlineLink": "A link inside a sentence (Terms and Privacy beside a checkbox).",
  "PromptBody": "PromptLayout's content inside a page that has its own header (a night with a recording problem).",
  "CountrySheet": "Searchable country list for the phone number, Singapore and Malaysia first.",
  "HeroBackground": "The mood gradient and glow behind the verdict.",
  "MailDemo": "Browser preview only. Stands in for the phone's mail app, open on the code email.",
  "IconChoiceGrid": "Multi-select as a grid of round icons with labels, four to a row. Chosen: Breath ring and a check.",
  "IconStack": "A short row of overlapping round icons, fading out towards the end: what's chosen, at a glance.",
  "CheckInCard": "How much was logged in a night’s Bedtime check-in, opening a sheet with each as an icon and its name.",
  "CheckInBanner": "A small bright banner that opens something: one line of text, what's chosen as fading icons, a chevron.",
  "SettingSwitch": "A label (with an optional icon) and a switch. Greyed out when disabled.",
  "SegmentedControl": "iOS-style segmented control with a sliding Breath thumb. On a card (onCard) the track is a faint Moon wash; a segment with nothing behind it is dimmed (disabled). Used for the report clip card: Snoring | Breath gaps.",
  "FormGroup": "Grouped form card with a title and footer. Outlines on focus and on error. onSheet for use inside a sheet.",
  "FormTitle": "The one section label: small, uppercase, Mist, 1 pt tracking.",
  "PhoneField": "Phone number with a flag and country-code chip; formats as you type. Exports CountrySheet (searchable, Singapore and Malaysia first).",
  "Checkbox": "A 44 pt checkbox with a sentence beside it that can hold inline links (InlineLink).",
  "WheelPicker": "A scroll wheel for one number from a range; three side by side make a date (date of birth). Tap a row or swipe; adjustable for screen readers.",
  "RulerPicker": "A ruler to drag under a needle (height, weight), with − / + and a number you can type.",
  "AboutYou": "Gender, age, height, weight and where you live as tiles; each opens a small sheet for that one question.",
  "FormInput": "A plain text input row.",
  "FormDivider": "Hairline between rows.",
  "ShareUsage": "The Share usage analytics switch, the same in set-up and Profile. On by default.",
  "SettingRow": "Row with icon, title and detail. Chevron opens a page; an action pill acts in place.",
  "VerdictActions": "The verdict's buttons, in the card and the sticky footer: the next step as a pill in the mood's colour, and optionally a round outlined icon button beside it (Unusual night: remedies).",
  "CareRequestSheet": "“Talk to our sleep care team”, everywhere: the Snoraire logo, what will be shared (this night’s report, or recent nights from Profile), Request a call back or Not now, then Thanks, we’ll be in touch.",
  "SetupGuideSheet": "Before recording: a photo (to come), three setup tips, Start recording and Don’t show again.",
  "RemediesSheet": "Remedies to try: a full-height sheet of the check-in remedies by group, each with one plain line.",
  "DataCard": "Results card in two shapes, wide and square: label, visual or number, one line of insight.",
  "BigNumber": "The big number in a card. No small units.",
  "EmailCodeSheet": "Email check: a short “Check your email” sheet, then six code boxes and Paste code.",
  "BottomSheet": "Sheet over a dimmed screen. Tap outside or drag down to close.",
  "ExplainSheet": "Short explanation in a sheet, with an optional action.",
  "TopSheet": "The bottom sheet's twin, dropping down from the top (the Reports calendar). Drag up or tap outside to close.",
  "LargeSheet": "Near full-height sheet for “more” on a card.",
  "PermissionSheet": "Asks again for a permission, or points to Settings if the system won’t ask.",
  "Toast": "Short confirmation that fades in and out.",
  "SystemAlertHost": "Browser preview only: stands in for the iOS permission alert.",
  "RecordDial": "The record button in a ring of ticks. Tap to start.",
  "ListeningRing": "Stop button inside bars that move with the sound level.",
  "MonthCalendar": "A month of nights, each ringed by its Snore Score; ‹ › for months, tap the title for a month and year grid.",
  "SnoringChart": "The night’s sound level against a dB scale, with events marked above. Overview: tap to pick a moment. Explore: playhead, zoom.",
  "ScoreRing": "Ring filled to a fraction, with an icon or number inside.",
  "RampFill": "Fills a bar with the loudness ramp up to the colour its value reaches, like the score rings.",
  "HourlyBars": "Minutes or counts per hour of the night.",
  "ComparisonIndicator": "Trend arrow with words: more, about or less than usual.",
  "ClipPlayer": "Large clip player: waveform with pause and loud-breath marks, scrubber, play/pause.",
  "PrivacyFooter": "“Private by default” page footer: a large lock and one line.",
  "HighlightTile": "Breath gaps on the report: the same blue card at every level, arriving with a flip, its ring breathing, with an (i) in the corner.",
  "MellowSnoreTile": "Snore Score on the report, beside Breath gaps: a ring with the number, a level chip and Listen.",
  "MellowVerdict": "The night's verdict on the report: headline, a sentence and one button by mood, on softened mood colours with no graph.",
  "ListenButton": "Goes from a score to the sound behind it. On a severe night, on Breath gaps, two lights run around its border and a small sound wave moves, then both rest.",
  "BorderShine": "A light that runs around a border: a bright head fading into a long Breath tail.",
  "FlipLine": "One muted line that takes turns between a few (Reports: length of recording, then its times).",
  "CautionSheet": "Before something that can't be undone: what goes, what stays, then keep or delete. Calm, not scary."
};

const GROUPS = [
  ['Foundations', [['AppText'], ['Icon'], ['Logo']]],
  ['Page structure and templates', [['PageTitle'], ['DetailPage'], ['PromptLayout'], ['PromptBody', 'PromptLayout'], ['AmbientGradient'], ['TabBar']]],
  ['Buttons and controls', [['Button'], ['IconButton'], ['InfoButton'], ['Avatar'], ['InlineLink', 'Checkbox'], ['IconChoiceGrid'], ['IconStack'], ['SettingSwitch', 'SettingRows'], ['SegmentedControl']]],
  ['Forms and rows', [['FormGroup', 'Form'], ['FormTitle', 'Form'], ['FormInput', 'Form'], ['FormDivider', 'Form'], ['PhoneField'], ['CountrySheet', 'PhoneField'], ['Checkbox'], ['WheelPicker', 'Pickers'], ['RulerPicker', 'Pickers'], ['AboutYou'], ['SettingRow', 'SettingRows'], ['ShareUsage']]],
  ['Cards', [['CheckInBanner'], ['VerdictActions'], ['HeroBackground'], ['DataCard'], ['BigNumber', 'DataCard']]],
  ['Sheets and feedback', [['BottomSheet'], ['TopSheet'], ['ExplainSheet'], ['LargeSheet'], ['CareRequestSheet', 'CareRequest'], ['RemediesSheet'], ['SetupGuideSheet'], ['CautionSheet'], ['EmailCodeSheet'], ['MailDemo'], ['PermissionSheet'], ['Toast'], ['SystemAlertHost']]],
  ['Recording', [['RecordDial'], ['ListeningRing']]],
  ['Reports', [['MonthCalendar'], ['FlipLine'], ['CheckInCard'], ['HighlightTile', 'ReportTrio'], ['MellowSnoreTile', 'ReportTrio'], ['MellowVerdict', 'ReportTrio'], ['ListenButton'], ['BorderShine']]],
  ['Data visualisation', [['SnoringChart'], ['ScoreRing'], ['RampFill'], ['HourlyBars'], ['ComparisonIndicator']]],
  ['Audio', [['ClipPlayer']]],
  ['Recording Details parts', [['PrivacyFooter']]],
];
// Every exported component shows: anything not placed in GROUPS lands in "Other" (place it properly)
// Not on the page: a layout helper
const NOT_ON_PAGE = ['ReportTrio'];
const listed = new Set([...GROUPS.flatMap(([, items]) => items.map(([name]) => name)), ...NOT_ON_PAGE]);
const unlisted = Object.entries(sources)
  .filter(([f]) => /(design-system|src)\/components\/[^/]+\.tsx$/.test(f))
  .flatMap(([f, src]) => [...src.matchAll(/export function ([A-Z]\w+)/g)].map((m) => [m[1], basename(f, '.tsx')]))
  .filter(([name], i, all) => !listed.has(name) && all.findIndex(([n]) => n === name) === i);
if (unlisted.length) {
  console.warn(`Components not in GROUPS (shown under Other): ${unlisted.map(([n]) => n).join(', ')}`);
  GROUPS.push(['Other', unlisted]);
}

const components = GROUPS.map(([group, items]) => ({
  group,
  items: items.map(([name, file = name]) => {
    const shared = `design-system/components/${file}.tsx`;
    const own = `${APP}/src/components/${file}.tsx`;
    const path = shared in sources ? shared : own;
    const src = sources[path] ?? '';
    return { name, path, doc: BLURB[name] ?? docOf(src, name), used: usedIn(name) };
  }),
}));

// Logo: white paths; drawn in currentColor so the page can tint it.
const logo = (file) => read(`${APP}/assets/brand/${file}`).replace(/fill="white"/g, 'fill="currentColor"').replace(/<svg /, '<svg aria-hidden="true" ');

// ---------- Copy images ----------

mkdirSync(join(out, 'img'), { recursive: true });
const IMAGES = [
  'onboarding/1-hear.jpg', 'onboarding/2-private.jpg', 'onboarding/3-pattern.jpg',
  'permissions/microphone.png', 'permissions/notifications.png', 'prompts/update.png',
  'problems/space.png', 'problems/start.png', 'problems/faint.png', 'problems/stopped.png', 'problems/app-closed.png',
  'icon.png', 'android-icon-foreground.png', 'android-icon-background.png', 'android-icon-monochrome.png',
];
for (const img of IMAGES) copyFileSync(join(root, APP, 'assets', img), join(out, 'img', basename(img)));

// Logos on a Midnight tile for the README (white logos vanish on GitHub's light theme).
mkdirSync(join(root, 'design-system/img'), { recursive: true });
const tile = (file, w, h, pad) => {
  const svg = read(`${APP}/assets/brand/${file}`);
  const [, vw, vh] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${Number(vw) + pad * 2} ${Number(vh) + pad * 2}"><rect width="100%" height="100%" rx="${pad / 2}" fill="#0B1020"/><g transform="translate(${pad} ${pad})">${inner}</g></svg>`;
};
writeFileSync(join(root, 'design-system/img/logo-stacked.svg'), tile('snoraire-logo.svg', 160, 160, 24));
const hv = read(`${APP}/assets/brand/snoraire-logo-hori.svg`).match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
writeFileSync(join(root, 'design-system/img/logo-horizontal.svg'), tile('snoraire-logo-hori.svg', 260, Math.round((260 * (Number(hv[2]) + 48)) / (Number(hv[1]) + 48)), 24));

// Swatches for design-system/README.md, written from the tokens on every run (so they can't drift).
mkdirSync(join(root, 'design-system/swatches'), { recursive: true });
const kebab = (n) => n.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const chipSvg = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="28" viewBox="0 0 56 28"><rect width="56" height="28" rx="6" fill="#0B1020"/><rect x="0.5" y="0.5" width="55" height="27" rx="6" fill="${fill}" stroke="#8892a6" stroke-opacity="0.5"/></svg>`;
const gradSvg = (stops, w = 56, vertical = true) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28"><defs><linearGradient id="g"${vertical ? ' x1="0" y1="0" x2="0" y2="1"' : ''}>${stops.map((x) => `<stop offset="${x.offset}" stop-color="${x.color}"/>`).join('')}</linearGradient></defs><rect x="0.5" y="0.5" width="${w - 1}" height="27" rx="6" fill="url(#g)" stroke="#8892a6" stroke-opacity="0.5"/></svg>`;
for (const p of palette) writeFileSync(join(root, `design-system/swatches/${kebab(p.name)}.svg`), chipSvg(p.hex));
for (const c of colorLines) if (!hexOf[c.name]) writeFileSync(join(root, `design-system/swatches/${kebab(c.name)}.svg`), chipSvg(c.value));
for (const l of loudness) writeFileSync(join(root, `design-system/swatches/loud-${kebab(l.name)}.svg`), chipSvg(l.hex));
writeFileSync(join(root, 'design-system/swatches/loudness-ramp.svg'), gradSvg(loudness.map((l, i) => ({ offset: i / (loudness.length - 1), color: l.hex })), 200, false));
for (const g of gradients) writeFileSync(join(root, `design-system/swatches/gradient-${kebab(g.name)}.svg`), gradSvg(g.stops));

// ---------- Page ----------
// Same structure as the Surge and Neufin design systems: a left panel with grouped links, one page per link.

// Screens and store images are made by capture-images.py and committed; here they're only copied.
for (const dir of ['screens', 'store']) {
  mkdirSync(join(out, dir), { recursive: true });
  for (const f of readdirSync(join(root, 'design-system', dir)).filter((n) => n.endsWith('.jpg'))) copyFileSync(join(root, 'design-system', dir, f), join(out, dir, f));
}
copyFileSync(join(root, 'prototype/assets/store/play-store-512.png'), join(out, 'store/play-store-512.png'));
copyFileSync(join(root, 'prototype/assets/notification-icon.png'), join(out, 'img/notification-icon.png'));

const contrast = (hex) => {
  const lum = (h) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const a = lum(hex);
  const b = lum('#0B1020');
  return ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(1);
};
const css = (g) => `linear-gradient(180deg, ${g.stops.map((s) => `${s.color} ${s.offset * 100}%`).join(', ')})`;
const gradient = Object.fromEntries(gradients.map((g) => [g.name, css(g)]));

// Left panel. The id is the URL hash (#logo) and the id of its page below.
const nav = [
  ['Brand', [['overview', 'Overview'], ['logo', 'Logo'], ['colour', 'Colour'], ['typography', 'Typography'], ['space', 'Spacing and corners'], ['illustration', 'Illustration'], ['icons', 'Icons'], ['motion', 'Motion'], ['voice', 'Tone of voice'], ['a11y', 'Accessibility']]],
  ['Product', [['screens', 'Screens'], ['components', 'Components'], ['store', 'App Store and Google Play']]],
  ['Developers', [['tokens', 'Tokens'], ['all-components', 'All components'], ['patterns', 'Patterns']]],
];
const flatNav = nav.flatMap(([, items]) => items);
const page = (id, body, lead = '') => {
  const at = flatNav.findIndex(([x]) => x === id);
  const [prev, next] = [flatNav[at - 1], flatNav[at + 1]];
  return `<section class="page" id="${id}" tabindex="-1" aria-label="${flatNav[at][1]}">
  <header class="page-head"><h1>${id === 'overview' ? 'Snoraire design system' : flatNav[at][1]}</h1>${lead ? `<p>${lead}</p>` : ''}</header>
  ${body}
  <nav class="pager" aria-label="Previous and next page">${prev ? `<a href="#${prev[0]}">← ${prev[1]}</a>` : '<span></span>'}${next ? `<a href="#${next[0]}">${next[1]} →</a>` : ''}</nav>
</section>`;
};
const sec = (title, body, intro = '') => `<div class="sec"><h2>${title}</h2>${intro ? `<p class="intro">${intro}</p>` : ''}${body}</div>`;
const cards = (items) => `<div class="cards">${items.map(([t, d]) => `<div><b>${t}</b>${d}</div>`).join('')}</div>`;
const swatch = (value, name, note) => `<figure class="swatch"><div style="background:${esc(value)}"></div><figcaption><b>${esc(name)}</b>${value.startsWith('linear') ? '' : `<code>${esc(value)}</code>`}<span>${esc(note)}</span></figcaption></figure>`;
const cap = (t) => t[0].toUpperCase() + t.slice(1);

const phone = (file, title, text) => `
      <figure class="shot"><div class="phone"><img src="screens/${file}.jpg" width="804" height="1748" alt="${esc(title)} screen" loading="lazy"></div><figcaption><b>${esc(title)}</b>${esc(text)}</figcaption></figure>`;

const CHAPTERS = [
  ['The first evening', '', [
    ['walkthrough', 'Walkthrough', 'Three pages, one promise each. The phone is all you need.'],
    ['microphone', 'Microphone', 'The reason comes before the permission, never after.'],
    ['about-you', 'About you', 'Five short questions, one small sheet at a time.'],
  ]],
  ['Bedtime', '', [
    ['home', 'Home', 'One button. One useful line above it.'],
    ['recording', 'Recording', 'The ring moves with the sound in the room, so you can see it’s listening.'],
    ['bedtime-check-in', 'Bedtime check-in', 'What may affect tonight, and any remedies.'],
  ]],
  ['The next morning', '', [
    ['report-ordinary', 'The report', 'Two scores, one plain sentence, one next step.'],
    ['night-in-sound', 'Your night in sound', 'The whole night on one line. Tap a moment to hear it.'],
    ['calendar', 'Calendar', 'A ring for each recorded night, filled by its Snore Score.'],
  ]],
  ['When something goes wrong', '', [
    ['no-space', 'Not enough space', 'Says how much is needed.'],
    ['could-not-hear', 'Couldn’t hear clearly', 'The problem, the reason and the fix, in three short lines.'],
    ['stopped', 'Stopped in the night', 'What was recorded is still saved.'],
  ]],
];

// Live components: prototype/preview/storybook.tsx mounts one into each data-story slot.
const story = (id, title, text) => `<article class="story"><div class="stage"><div data-story="${id}"></div></div><div class="about"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}</div></article>`;

const STORE = [
  ['1-record', 'Record your sleep with just your phone'],
  ['2-start', 'One tap at bedtime'],
  ['3-report', 'See your night, in plain words'],
  ['4-listen', 'Hear what happened'],
  ['5-private', 'Private. Recordings stay on your phone.'],
];
const storeRow = (shop) => STORE.map(([f, title]) => `<figure><img src="store/${shop}-${f}.jpg" alt="${esc(title)}" loading="lazy"><figcaption><a href="store/${shop}-${f}.jpg" download aria-label="Download: ${esc(title)}">Download</a></figcaption></figure>`).join('');

const iconSvg = (i) => (i.d ? `<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${i.d}"/></svg>` : `<svg viewBox="0 0 48 48" aria-hidden="true">${i.paths.map((x) => `<path d="${x.d}"${x.evenodd ? ' fill-rule="evenodd" clip-rule="evenodd"' : ''}/>`).join('')}</svg>`);
const allIcons = [...icons, ...healthIcons];
const colourRow = (value, name, note) => `<tr><td><span class="dab" style="background:${esc(value)}"></span></td><td><code>${esc(name)}</code></td><td><code>${esc(value)}</code></td><td>${esc(note)}</td></tr>`;
const roles = colorLines.filter((c) => !hexOf[c.name] || c.name !== c.ref);

const styles = `
  :root { ${palette.map((p) => `--${p.name}:${p.hex}`).join('; ')}; --line:rgba(179,189,211,.2); }
  * { box-sizing:border-box; }
  html, body { height:100%; margin:0; }
  body { background:var(--midnight); color:var(--moon); font:400 16px/1.6 Inter, system-ui, sans-serif; }
  h1,h2,h3,p,figure,ul,dl,dd { margin:0; }
  h1,h2,h3 { font-family:Montserrat, system-ui, sans-serif; font-weight:600; }
  h1 { font-size:40px; line-height:1.2; } h2 { font-size:24px; line-height:1.3; } h3 { font-size:18px; line-height:1.4; }
  a { color:var(--breath); } b { font-weight:600; }
  :focus-visible { outline:2px solid var(--breath); outline-offset:2px; border-radius:6px; } .page:focus { outline:0; }
  code { font:13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color:var(--mist); }

  .shell { display:grid; grid-template-columns:280px minmax(0,1fr); height:100%; }
  .sidebar { display:flex; flex-direction:column; overflow-y:auto; background:var(--night); border-right:1px solid var(--line); }
  .sidebar-top { padding:32px 24px 24px; border-bottom:1px solid var(--line); }
  .sidebar-top a { display:inline-block; color:var(--moon); } .sidebar-top svg { height:28px; width:auto; display:block; }
  .sidebar-top span { display:block; margin-top:12px; font-size:14px; color:var(--mist); }
  .sidebar-nav { flex:1; padding:16px 12px 32px; }
  .sidebar-nav div + div { margin-top:24px; padding-top:16px; border-top:1px solid var(--line); }
  .sidebar-nav b { display:block; padding:8px 12px; }
  .sidebar-nav a { display:block; min-height:32px; padding:4px 12px; border-left:4px solid transparent; border-radius:4px; color:var(--moon); text-decoration:none; }
  .sidebar-nav a:hover { background:var(--midnight); }
  .sidebar-nav a[aria-current] { background:var(--deep); border-left-color:var(--breath); font-weight:600; }
  .sidebar-foot { padding:16px 24px; border-top:1px solid var(--line); font-size:14px; color:var(--mist); }
  .menu { display:none; }
  .content { overflow-y:auto; height:100%; }

  .page { max-width:1120px; margin:0 auto; padding:64px 64px 48px; } .page[hidden] { display:none; }
  .page-head { padding-bottom:32px; margin-bottom:48px; border-bottom:1px solid var(--line); }
  .page-head p { margin-top:12px; font-size:18px; color:var(--mist); max-width:46rem; }
  .sec { margin-bottom:64px; } .sec > h2 + * { margin-top:24px; } .sec > h2 + .intro { margin-top:8px; } .intro { color:var(--mist); max-width:46rem; } .intro + * { margin-top:24px; }
  .pager { display:flex; justify-content:space-between; gap:24px; margin-top:64px; padding-top:24px; border-top:1px solid var(--line); } .pager a { padding:8px 0; }

  .lockup { display:grid; grid-template-columns:2fr 3fr; margin-bottom:64px; border:1px solid var(--line); border-radius:24px; overflow:hidden; }
  .lockup > :first-child { display:grid; place-items:center; min-height:240px; color:#fff; background:${gradient.splash}; } .lockup svg { width:150px; height:auto; }
  .lockup p { align-self:center; padding:32px 48px; font:600 24px/1.4 Montserrat, sans-serif; }
  .cards { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px,1fr)); gap:16px; } .cards > div { background:var(--deep); border-radius:16px; padding:20px 24px; } .cards b { display:block; margin-bottom:4px; }
  .swatches { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:32px 16px; } .swatch > div { height:96px; border-radius:16px; border:1px solid var(--line); }
  .swatch figcaption { display:flex; flex-direction:column; gap:2px; padding-top:12px; font-size:14px; } .swatch b { font-size:16px; } .swatch span { color:var(--mist); } .swatch code { overflow-wrap:anywhere; }
  .ramp { height:40px; border-radius:12px; margin-bottom:24px; background:linear-gradient(90deg, ${loudness.map((l) => l.hex).join(', ')}); }
  .logos { display:grid; gap:16px; grid-template-columns:repeat(3, minmax(0,1fr)); } .logos > div { border-radius:16px; min-height:240px; display:grid; place-items:center; padding:24px; } .logos svg { width:100%; height:auto; display:block; }
  .art { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:32px 16px; } .art img { width:100%; aspect-ratio:1; object-fit:cover; display:block; border-radius:16px; } .art figcaption { padding-top:12px; font-size:14px; color:var(--mist); }
  .named { display:grid; grid-template-columns:repeat(auto-fill, minmax(128px,1fr)); gap:28px 12px; } .named svg { width:28px; height:28px; fill:var(--moon); display:block; margin-bottom:8px; } .named code { overflow-wrap:anywhere; }
  .bar { height:16px; border-radius:4px; background:var(--breath); } .corner { width:64px; height:64px; background:var(--deep); border:1px solid var(--breath); }
  .demo { display:grid; grid-template-columns:120px 1fr; gap:16px; margin-top:16px; }
  .demo button, .menu { min-height:48px; padding:0 20px; border:0; border-radius:999px; background:var(--breath); color:var(--midnight); font:400 16px Montserrat, sans-serif; cursor:pointer; }
  .track { height:48px; border-radius:999px; background:var(--deep); overflow:hidden; position:relative; } .dot { position:absolute; top:10px; left:10px; width:28px; height:28px; border-radius:50%; background:var(--breath); }
  .scroll { overflow-x:auto; } table { width:100%; border-collapse:collapse; } th, td { text-align:left; padding:12px 16px 12px 0; border-bottom:1px solid var(--line); vertical-align:top; } th { color:var(--mist); font-weight:400; }
  .small { font-size:14px; } .dab { display:block; width:40px; height:24px; border-radius:6px; border:1px solid var(--line); } s { color:var(--mist); }

  .row { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:32px; }
  .phone { max-width:280px; background:var(--night); border-radius:44px; padding:8px; box-shadow:0 0 0 1px #4A5266; } .phone img { display:block; width:100%; height:auto; border-radius:36px; }
  .shot figcaption { padding-top:16px; font-size:14px; color:var(--mist); max-width:280px; } .shot b { display:block; font-size:16px; color:var(--moon); }
  .stories { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:40px 16px; align-items:start; }
  .story { min-width:0; } .stage { background:var(--night); border:1px solid var(--line); border-radius:24px; padding:28px 20px; min-height:200px; display:grid; align-items:center; justify-items:center; } .stage > div { width:100%; max-width:380px; min-width:0; }
  .about { padding-top:16px; } .about p { font-size:14px; color:var(--mist); }
  .shop { display:grid; grid-template-columns:repeat(5, minmax(0,1fr)); gap:16px; } .shop img, .feature img { width:100%; height:auto; display:block; border-radius:16px; box-shadow:0 0 0 1px var(--line); }
  .shop a, .feature a { display:inline-block; padding:10px 0; font-size:14px; } .play { display:grid; grid-template-columns:minmax(0,1fr) 200px; gap:16px; margin-bottom:16px; }
  .ai.notify { border-radius:50%; background:#225ED8 url(img/notification-icon.png) center/56px no-repeat; } .ai.bar-icon { border-radius:16px; background:var(--night) url(img/notification-icon.png) center/24px no-repeat; border:1px solid var(--line); } .after { margin-top:12px; font-size:14px; }
  .feature img.layer { background:var(--deep); }
  .store-icon { width:200px; margin-bottom:16px; }
  .appicons { display:flex; flex-wrap:wrap; gap:24px; } .appicons figure { width:112px; font-size:14px; color:var(--mist); } .appicons figcaption { margin-top:8px; }
  .ai { width:112px; height:112px; display:block; } .ai.ios { border-radius:22.37%; }
  .ai.android { background-image:url(img/android-icon-foreground.png), url(img/android-icon-background.png); background-size:150%, 150%; background-position:center; }
  .ai.themed { background:#3C465A url(img/android-icon-monochrome.png) center/150%; border-radius:50%; }

  @media (max-width:900px) {
    .shell { grid-template-columns:minmax(0,1fr); }
    .sidebar { position:fixed; inset:0 auto 0 0; width:280px; z-index:5; visibility:hidden; transform:translateX(-100%); transition:transform .3s, visibility .3s; } .menu-open .sidebar { transform:none; visibility:visible; }
    .menu { display:block; position:fixed; top:12px; right:12px; z-index:6; }
    .page { padding:72px 16px 32px; } h1 { font-size:32px; }
    .lockup, .stories, .logos { grid-template-columns:minmax(0,1fr); } .lockup p { padding:24px; font-size:20px; } .swatches, .art { grid-template-columns:repeat(2, minmax(0,1fr)); }
    .stage { padding:24px 10px; } .play { grid-template-columns:minmax(0,1fr); } .play .feature + .feature img, .store-icon img { width:120px; }
    td[style*='240px'] { width:36% !important; }
    .row, .shop { display:flex; overflow-x:auto; gap:16px; padding:2px 2px 12px; } .row > *, .shop > * { flex:0 0 240px; }
  }
  @media (prefers-reduced-motion:reduce) { .sidebar { transition:none; } }`;

// The launcher cuts one adaptive icon to its own shape; themed icons use the monochrome layer.
const androidIcons = `<figure><span class="ai android" style="border-radius:50%" role="img" aria-label="Android icon, circle"></span><figcaption>Android, circle</figcaption></figure>
    <figure><span class="ai android" style="border-radius:32%" role="img" aria-label="Android icon, rounded"></span><figcaption>Android, rounded</figcaption></figure>
    <figure><span class="ai android" style="border-radius:50% 50% 50% 14%" role="img" aria-label="Android icon, teardrop"></span><figcaption>Android, teardrop</figcaption></figure>
    <figure><span class="ai themed" role="img" aria-label="Android themed icon"></span><figcaption>Android, themed</figcaption></figure>`;
const androidLayers = [['foreground', 'Foreground'], ['background', 'Background'], ['monochrome', 'Monochrome']];

const illustrations = [['1-hear.jpg', 'Onboarding: record your sleep'], ['2-private.jpg', 'Onboarding: private'], ['3-pattern.jpg', 'Onboarding: when to get checked'], ['microphone.png', 'Microphone permission'], ['notifications.png', 'Notifications permission'], ['update.png', 'App update'], ['space.png', 'Not enough space'], ['start.png', 'Couldn’t start recording'], ['faint.png', 'Couldn’t hear clearly'], ['stopped.png', 'Stopped in the night'], ['app-closed.png', 'Paused: another app closed Snoraire']];

const pages = [
  page('overview', `
  <div class="lockup"><div>${logo('snoraire-logo.svg')}</div><p>Snoraire shows people what happened while they slept and helps them decide what to do next.</p></div>
  ${sec('What Snoraire is', cards([['Private by default', 'Start at home, before any clinic, test or insurance question.'], ['Nothing extra to buy', 'Your phone does the work. No watch, ring or mat.'], ['Evidence you can hear', 'The night becomes short moments you can play back.'], ['A clearer next step', 'Know when to keep watching, when to share, and when to get checked.']]), 'A phone app by Easmed, for people in Singapore and Malaysia who think it’s just snoring. It records the night, finds snoring and breath gaps, and explains them in plain words.')}
  ${sec('The journey', `<div class="scroll"><table><tbody>${[['Dismissal', 'It’s just snoring.'], ['Curiosity', 'What does my night sound like?'], ['Evidence', 'I can hear it.'], ['Understanding', 'So that’s what it means.'], ['Concern', 'It keeps happening.'], ['Action', 'I should get this checked.']].map(([a, b]) => `<tr><td style="width:240px"><b>${a}</b></td><td>${b}</td></tr>`).join('')}</tbody></table></div>`, 'Each step needs its own message. Jumping straight to fear makes people delete the app.')}
  <p><a href="../prototype/">Open the prototype</a></p>`),

  page('logo', `
  ${sec('Colours', `<div class="logos">
    <div style="background:${gradient.splash};color:#fff"><div style="width:130px">${logo('snoraire-logo.svg')}</div></div>
    <div style="border:1px solid var(--line);color:var(--moon)"><div style="width:130px">${logo('snoraire-logo.svg')}</div></div>
    <div style="background:var(--deep);color:var(--mist)"><div style="width:210px">${logo('snoraire-logo-hori.svg')}</div></div></div>`, 'White on the splash gradient, Moon on dark, Mist when it signs off a page.')}
  ${sec('App icon', `<div class="appicons">
    <figure><img class="ai ios" src="img/icon.png" alt="App icon on iPhone"><figcaption>iPhone</figcaption></figure>
    ${androidIcons}</div>`)}
  ${sec('Downloads', '<p><a href="img/snoraire-logo.svg" download>Stacked logo, white SVG</a><br><a href="img/snoraire-logo-hori.svg" download>Horizontal logo, white SVG</a></p>')}`),

  page('colour', `
  ${sec('Palette', `<div class="swatches">${palette.map((p) => swatch(p.hex, cap(p.name), p.note)).join('')}</div>`)}
  ${sec('Loudness', `<div class="ramp" role="img" aria-label="Loudness, from cyan through yellow and orange to red"></div><div class="swatches">${loudness.map((l) => swatch(l.hex, { light: 'Light', moderate: 'Moderate', loud: 'Loud', veryLoud: 'Very loud' }[l.name] ?? l.name, '')).join('')}</div>`, 'Charts only, never text or buttons.')}
  ${sec('Gradients', `<div class="swatches">${gradients.map((g) => swatch(css(g), ...({ splash: ['Splash', 'Splash, Home, Recording'], hero: ['Ordinary night', 'Verdict card'], heroWatch: ['Moderate night', 'Verdict card'] }[g.name] ?? ['Severe night', 'Verdict card']))).join('')}</div>`)}`, 'Night, with one warm light.'),

  page('typography', `
  ${sec('Fonts', cards([['<span style="font:600 32px/1.4 Montserrat">Montserrat</span>', 'Titles and buttons'], ['<span style="font:400 32px/1.4 Inter">Inter</span>', 'Everything you read']]))}
  ${sec('Sizes', `<div class="scroll"><table><tbody>${typeScale.map((t) => `<tr><td style="width:150px">${esc(t.name)}<br><span class="small" style="color:var(--mist)">${t.size} / ${t.lh}</span></td><td style="font:${t.weight} ${t.size}px/${t.lh}px ${t.family}, sans-serif">You snored for 42 minutes</td><td class="small" style="color:var(--mist)">${esc(t.note)}</td></tr>`).join('')}</tbody></table></div>`)}`),

  page('space', `
  ${sec('Spacing', `<div class="scroll"><table><tbody>${space.map((x) => `<tr><td style="width:120px">${x.name}</td><td style="width:60px">${x.value}</td><td><div class="bar" style="width:${x.value * 4}px"></div></td></tr>`).join('')}</tbody></table></div>`)}
  ${sec('Corners', `<div class="swatches">${radius.map((r) => `<figure><div class="corner" style="border-radius:${Math.min(r.value, 32)}px"></div><figcaption style="padding-top:12px"><b>${r.name}</b> ${r.value}<br><span class="small" style="color:var(--mist)">${esc(r.note)}</span></figcaption></figure>`).join('')}</div>`)}`),

  page('illustration', `<div class="art">${illustrations.map(([f, t]) => `<figure><img src="img/${f}" alt="" loading="lazy"><figcaption>${t}</figcaption></figure>`).join('')}</div>`, 'Glowing line art on a deep blue sphere, with warm Lamp highlights.'),

  page('icons', `<div class="named">${allIcons.map((i) => `<div>${iconSvg(i)}<code>${i.name}</code></div>`).join('')}</div>`, 'Material Symbols, outlined. Health Icons for what Material doesn’t have.'),

  page('motion', `
  ${sec('Two speeds', presets.map((p) => `<div class="demo"><button type="button" data-d="${p.duration}" data-e="cubic-bezier(${p.easeInOut})">${cap(p.name)}</button><div class="track"><div class="dot"></div></div></div>`).join(''), 'Slow for arriving, fast for opening and closing.')}`, 'Everything starts and lands softly. No bounce.'),

  page('voice', `
  ${sec('Principles', `<div class="scroll"><table><thead><tr><th></th><th>Avoid</th><th>Use</th></tr></thead><tbody>${[['Plain', '17 respiratory events detected.', 'Your breathing was interrupted 17 times last night.'], ['Factual', 'You may have sleep apnoea.', 'You had many breath gaps last night.'], ['Calm', 'Poor sleep detected.', 'Last night was more broken than usual.'], ['Useful', 'Consult a doctor immediately.', 'Hear what happened at 2:14 am.']].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td><s>${b}</s></td><td>${c}</td></tr>`).join('')}</tbody></table></div>`)}
  ${sec('Moments', `<div class="scroll"><table><tbody>${[['First open', 'Let’s find out what happens while you sleep.'], ['A good night', 'A steadier night.'], ['A recording', '2:14 am. 40 seconds. Have a listen.'], ['Sharing with a partner', 'Here’s what last night sounded like.'], ['Couldn’t hear', 'Couldn’t hear clearly. Put your phone closer to the bed.'], ['Getting better', 'Your breathing was steadier this week.']].map(([a, b]) => `<tr><td style="width:240px">${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>`)}
  ${sec('Off limits', cards([['Diagnosing', 'We describe the night.'], ['Blaming', 'Not weight, age or drinking.'], ['Comparing people', '“Usual” means your own nights.'], ['Badges or streaks', 'Sleep isn’t a contest.'], ['Inventing urgency', 'No scary warnings.'], ['Overclaiming', 'Only what we can detect.']]))}`, 'Words a sleepy person understands at 6 am.'),

  page('a11y', cards([['Contrast', '7:1 for text, 3:1 for icons and chart marks.'], ['Touch targets', '44 pt or larger.'], ['Text size', '12 pt minimum. Scales to 200%.'], ['Not colour alone', 'Words for levels, shapes for chart events.'], ['Gestures', 'A tap alternative for every one.'], ['Reduce Motion', 'Always respected.']]), 'WCAG 2.2 AAA.'),

  page('screens', CHAPTERS.map(([title, , shots]) => sec(title, `<div class="row">${shots.map((x) => phone(...x)).join('')}</div>`)).join(''), 'In the order people meet them.'),

  page('components', `
  ${sec('Report', `<div class="stories">${story('three-nights', 'Scores and verdict', 'Switch between the three kinds of night.')}${story('night-in-sound', 'Your night in sound', 'Pick a moment, then press play. Playback is simulated.')}${story('calendar', 'Calendar', 'A ring for each night, filled by its Snore Score.')}${story('snoring', 'Data card', 'One number and the hours behind it.')}</div>`)}
  ${sec('Recording', `<div class="stories">${story('record-dial', 'Record button', 'Tap to start.')}${story('listening-ring', 'Listening ring', 'Bars move with the sound in the room.')}${story('check-in', 'Check-in', 'What you choose shows in the banner.')}</div>`)}
  ${sec('Buttons and controls', `<div class="stories">${story('buttons', 'Buttons', 'Blue by default, amber on a moderate night, coral on a severe one.')}${story('small-buttons', 'Icon button, avatar and info', '')}${story('tabs', 'Tab bar', '')}</div>`)}
  ${sec('Forms and settings', `<div class="stories">${story('form', 'Text field and checkbox', '')}${story('switches', 'Setting rows', '')}${story('ruler', 'Ruler', 'Height and weight.')}${story('wheel', 'Wheel', 'Date of birth.')}${story('privacy', 'Privacy footer', '')}</div>`)}`, 'Live from the app, with sample data.'),

  page('store', `
  ${sec('App Store', `<figure class="feature store-icon"><img src="img/icon.png" alt="App Store icon" loading="lazy" style="border-radius:22.37%"><figcaption><a href="img/icon.png" download="app-store-icon-1024.png" aria-label="Download the App Store icon">Download</a></figcaption></figure><div class="shop">${storeRow('app-store')}</div>`, 'Icon 1024 × 1024 (Apple rounds the corners), iPhone screenshots 1320 × 2868.')}
  ${sec('Google Play', `<div class="play"><figure class="feature"><img src="store/play-feature.jpg" alt="Feature graphic" loading="lazy"><figcaption><a href="store/play-feature.jpg" download aria-label="Download the feature graphic">Download</a></figcaption></figure><figure class="feature"><img src="store/play-store-512.png" alt="Google Play icon" loading="lazy" style="border-radius:20%"><figcaption><a href="store/play-store-512.png" download aria-label="Download the Google Play icon">Download</a></figcaption></figure></div><div class="shop">${storeRow('play-store')}</div>`, 'Feature graphic 1024 × 500, icon 512, phone screenshots 1080 × 1920.')}
  ${sec('Android home screen', `<div class="appicons">${androidIcons}</div>`, 'One adaptive icon. Each phone cuts it to its own shape.')}
  ${sec('Android icon files', `<div class="appicons">${androidLayers.map(([f, t]) => `<figure class="feature"><img class="layer" src="img/android-icon-${f}.png" alt="${t} layer" loading="lazy"><figcaption>${t}<br><a href="img/android-icon-${f}.png" download aria-label="Download the ${t.toLowerCase()} layer">Download</a></figcaption></figure>`).join('')}</div>`, 'Three layers, 1024 × 1024. Android combines the foreground and background, and tints the monochrome one for themed icons.')}
  ${sec('Android notification icon', `<div class="appicons"><figure class="feature"><span class="ai notify" role="img" aria-label="Notification icon, white on blue"></span><figcaption>In a notification</figcaption></figure><figure class="feature"><span class="ai bar-icon" role="img" aria-label="Notification icon in the status bar"></span><figcaption>In the status bar</figcaption></figure></div><p class="after"><a href="img/notification-icon.png" download>Download</a></p>`, 'White on transparent, 96 × 96. Android puts it on the splash blue, #225ED8.')}`),

  page('tokens', `
  ${sec('Colour', `<div class="scroll small"><table><thead><tr><th></th><th>Token</th><th>Value</th><th>Use</th></tr></thead><tbody>
    ${palette.map((p) => colourRow(p.hex, p.name, `${p.note}${Number(contrast(p.hex)) >= 3 ? ` · ${contrast(p.hex)}:1 on Midnight` : ''}`)).join('')}
    ${roles.map((c) => colourRow(c.value, c.name, c.note || (c.ref ? `= ${c.ref}` : ''))).join('')}
    ${loudness.map((l) => colourRow(l.hex, `loudness.${l.name}`, 'Charts only')).join('')}
    ${gradients.map((g) => colourRow(css(g), `gradients.${g.name}`, '')).join('')}</tbody></table></div>`)}
  ${sec('Layout', `<div class="scroll small"><table><tbody>${space.map((x) => `<tr><td><code>space.${x.name}</code></td><td>${x.value}</td><td>${esc(x.note)}</td></tr>`).join('')}${radius.map((r) => `<tr><td><code>radius.${r.name}</code></td><td>${r.value}</td><td>${esc(r.note)}</td></tr>`).join('')}
    <tr><td><code>TAB_BAR_CLEARANCE</code></td><td>96</td><td>Room under the floating tab bar</td></tr></tbody></table></div>`)}
  ${sec('Motion', `<div class="scroll small"><table><tbody>
    ${presets.map((p) => `<tr><td><code>motion.${p.name}</code></td><td>${p.duration} ms</td><td>easeOut <code>${p.easeOut}</code><br>easeIn <code>${p.easeIn}</code><br>easeInOut <code>${p.easeInOut}</code></td></tr>`).join('')}
    <tr><td><code>motion.ambient</code></td><td>${ambient} ms</td><td>Gradient drift, breathing</td></tr>
    <tr><td><code>motion.attention</code></td><td>${attention[1]} ms, rest ${attention[2]} ms</td><td>Light round the record ring</td></tr>
    <tr><td><code>motion.stagger</code></td><td>${stagger} ms</td><td>Delay between steps</td></tr>
    <tr><td><code>motion.hold</code></td><td>${hold} ms</td><td>How long a passing message stays</td></tr></tbody></table></div>`)}`),

  page('all-components', components.map((g) => sec(g.group, `<div class="scroll small"><table><tbody>${g.items.map((c) => `<tr><td style="width:200px"><a href="${REPO}/${c.path}">${c.name}</a></td><td>${esc(c.doc)}${c.used.length ? '' : ' (not used yet)'}</td></tr>`).join('')}</tbody></table></div>`)).join(''), `${components.reduce((n, g) => n + g.items.length, 0)} components, linked to their code.`),

  page('patterns', `<div class="scroll"><table><tbody>${[['Levels of detail', 'Page, then a small sheet for “why?”, then a large sheet for “more”.'], ['Pages from a row', 'Back names where it goes.'], ['Editing', 'Changes save on Save. Back discards them.'], ['Destructive actions', 'Confirm in a sheet, then a toast.'], ['Permissions', 'Ask in onboarding, then again in context.'], ['Empty states', 'A heading and one sentence on what to do.'], ['Charts', 'A sentence above, shapes in the legend, a text alternative.'], ['Home banner', 'One message at a time, by priority.'], ['Graphs behind text', 'Text keeps 7:1 at the brightest point.']].map(([a, b]) => `<tr><td style="width:240px"><b>${a}</b></td><td>${b}</td></tr>`).join('')}</tbody></table></div>`),
];

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Snoraire design system</title>
<link rel="icon" href="img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Montserrat:wght@400;600&display=swap" rel="stylesheet">
<style>${styles}</style>
</head>
<body>
<div class="shell">
  <aside class="sidebar" id="sidebar">
    <div class="sidebar-top"><a href="#overview" aria-label="Snoraire design system home">${logo('snoraire-logo-hori.svg')}</a><span>Design system</span></div>
    <nav class="sidebar-nav" aria-label="Design system">${nav.map(([section, items]) => `<div><b>${section}</b>${items.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</div>`).join('')}</nav>
    <div class="sidebar-foot">Powered by The Air Station</div>
  </aside>
  <button class="menu" type="button" aria-expanded="false" aria-controls="sidebar">Menu</button>
  <main class="content">
${pages.join('\n')}
  </main>
</div>
<script>
  // One page at a time, by the URL hash. Links to the old one-page version still land in the right place.
  const OLD = { brand: 'logo', type: 'typography' };
  const all = [...document.querySelectorAll('.page')], links = [...document.querySelectorAll('.sidebar-nav a')];
  const shell = document.querySelector('.shell'), menu = document.querySelector('.menu');
  const toggle = (open) => { shell.classList.toggle('menu-open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  const show = (moved) => {
    const hash = location.hash.slice(1), id = OLD[hash] || hash;
    const on = all.find((p) => p.id === id) || all[0];
    all.forEach((p) => { p.hidden = p !== on; });
    links.forEach((a) => (a.hash === '#' + on.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    document.title = (on === all[0] ? '' : on.getAttribute('aria-label') + ' · ') + 'Snoraire design system';
    toggle(false);
    if (moved) on.focus({ preventScroll: true });
    document.querySelector('.content').scrollTo(0, 0);
  };
  addEventListener('hashchange', () => show(true));
  menu.addEventListener('click', () => toggle(!shell.classList.contains('menu-open')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && shell.classList.contains('menu-open')) { toggle(false); menu.focus(); } });
  show(false);
  // Motion demos use the real durations and curves.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.demo button').forEach((b) => b.addEventListener('click', () => {
    const dot = b.nextElementSibling.firstElementChild, end = b.nextElementSibling.clientWidth - 48, at = dot.dataset.at === '1';
    const x = (on) => 'translateX(' + (on ? end : 0) + 'px)';
    dot.animate([{ transform: x(at) }, { transform: x(!at) }], { duration: still ? 0 : +b.dataset.d, easing: b.dataset.e, fill: 'forwards' });
    dot.dataset.at = at ? '0' : '1';
  }));
</script>
<script src="storybook.js" defer></script>
</body>
</html>`;

for (const f of ['snoraire-logo.svg', 'snoraire-logo-hori.svg']) copyFileSync(join(root, APP, 'assets/brand', f), join(out, 'img', f));

// Images keep their names across versions, so tag each with a hash of its contents: a changed image always reloads.
// storybook.js is built just before this (prototype/scripts/build-storybook.mjs), so it gets one too.
const fingerprint = (file) => createHash('sha1').update(readFileSync(join(out, file))).digest('hex').slice(0, 8);
writeFileSync(join(out, 'index.html'), html.replace(/(?:(?:img|screens|store)\/[\w.-]+\.(?:png|jpg|svg)|storybook\.js(?="))/g, (file) => `${file}?v=${fingerprint(file)}`));
console.log(`Design system written to preview-dist/design-system/index.html (${(html.length / 1024).toFixed(0)} KB, ${allIcons.length} icons, ${components.reduce((n, g) => n + g.items.length, 0)} components)`);
