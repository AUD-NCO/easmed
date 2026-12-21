---
name: atenvia-qa
description: Full quality check of the Atenvia prototype (V1 and V2) before showing or deploying it. Use when asked to QA, audit, test, "check everything", verify nothing is hardcoded or broken, or confirm the design system drives every page. Runs a static design-system and dead-code audit, a production build, and a page-by-page, interaction-by-interaction browser check, then a visual review of screenshots.
---

# Atenvia QA

Atenvia is a Next.js app built on IBM Carbon. Two prototype versions live in one app:

- **V1** at `/v1` (login) and `/v1/*`: wrapped in `.at-v1`, shown in the temporary black-and-white palette.
- **V2** at `/v2` (login) and `/v2/dashboard`, `/v2/patients`, `/v2/alerts`, `/v2/settings`, plus `/v2/doctors` and `/v2/machines` for The Air Station internal persona. Brand palette.

## The rules being checked

1. **Every colour comes from the palette** in `app/carbon.scss` (`$at-palette-brand`, `$at-palette-mono`). Nowhere else holds a colour value: not app classes, not components, not charts. Code uses `var(--cds-*)` (Carbon tokens) or `var(--at-*)` (palette and derived tokens). Charts get colours from `lib/status.js`, which only holds `var(--at-chart-*)`.
2. **V1 is black and white by palette only.** `.at-v1` applies `$at-palette-mono`. No structural difference from the brand version. Removing the `.at-v1` rule and map gives V1 the brand colours.
3. **Carbon is used as is.** Any `.cds--*` override sits under an "Approved exception" comment in `app/carbon.scss`. No inline styles except the Patients table column widths.
4. **Nothing unused:** no unused imports, modules, exports, `at-*` classes, assets or data files. No `console.log`, TODO or placeholder text.
5. **Nothing broken:** no console errors or React warnings, no horizontal scroll at 1056–1920px, no desktop-only screen at desktop sizes, every button and link has an accessible name, images load.
6. **Wording:** never describe V1 or its source design negatively, anywhere.

## Steps

Run from the project root. Fix what fails, then run the failing step again until it passes. Report results plainly, including anything skipped.

1. **Static audit** (seconds):
   ```
   node .claude/skills/atenvia-qa/scripts/static-audit.mjs
   ```
2. **Production build** in a scratch copy, so the dev server on 4200 is untouched:
   ```
   rsync -a --delete --exclude node_modules --exclude .next --exclude .git ./ <scratch>/atenvia-build/
   ln -s "$PWD/node_modules" <scratch>/atenvia-build/node_modules   # once
   cd <scratch>/atenvia-build && npx next build && npx next start -p 4301
   ```
3. **Browser check** (about 5–10 minutes). Run it in the background; it prints each page as it finishes and every step has a time limit, so it never hangs:
   ```
   node --experimental-websocket .claude/skills/atenvia-qa/scripts/browser-check.mjs http://localhost:4301 <scratch>/qa
   ```
   It visits 21 pages (V1, V2 doctor, V2 internal team, one patient per status) at 1056, 1440 and 1920px, then hovers the first row of each table, clicks every tab, content switcher, header action, row menu and toggletip, and opens every dropdown and picks each of its options (including the clinic switcher), one at a time, and checks errors, overflow and colour after each.
   `NOTE` lines list V2 colours outside the brand palette: look at them, they're not failures by themselves (Carbon's own notification tints are expected).
4. **Visual review.** Open every screenshot in `<scratch>/qa` and look, section by section, for: misaligned left edges, doubled or half-width lines, boxes inside boxes, uneven column bottoms, text cut off, empty space with no empty state, wrong wording. Automated checks don't catch these.
5. **Report** to the user: what passed, what was fixed (file and why), what's left. Don't commit or deploy unless asked.

## When changing colours

Edit only the palette maps in `app/carbon.scss`. Both maps must have the same keys (the audit checks). Check contrast for any text colour you change: 4.5:1 for text, 3:1 for borders and icons.
