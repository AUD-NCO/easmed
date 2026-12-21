# Atenvia

The Air Station's second product: a desktop web app where clinics (doctors, nurses, sleep technologists) see their referred patients' sleep study results, CPAP therapy data and notes from The Air Station team.

This is a prototype built on the IBM Carbon Design System, in the Atenvia brand colours. It runs on mock JSON data so the front end team can rebuild it against real APIs.

Live prototype: https://atenvia-mu.vercel.app (Vercel project `atenvia`; redeploy with `vercel --prod` from this folder).

## Two versions

| Version | Link | What it is |
| --- | --- | --- |
| V1 | `/v1` (login), `/v1/dashboard` | The earlier screen direction (left navigation; patient card, sleep report, CPAP report and clinical notes as tabs; notifications and priority alerts), rebuilt in Carbon, shown in black and white for now (palette only, see Design system), with feedback from the doctor usability sessions applied. Code in `app/v1/`, `components/v1/`, `lib/v1.js`. |
| V2 | `/v2` (login), `/v2/dashboard`. `/` opens `/v2` | The current design described below. |

Fields the mock data doesn't have are made up from each patient's ID, so they're the same on every load: clinical ones (central AHI, P95 pressure, sleep study detail, hypnogram, heart rate) in `lib/clinical.js`, and personal ones (caregiver, medical history, address) in `lib/profile.js`, both used by both versions; V1-only ones (files) in `lib/v1.js`.

## Run it

```bash
npm install
npm run dev      # http://localhost:4200
```

Any demo account on the login screen works. The password field is not checked. V1's login needs nothing typed.

## Two personas (V2)

| Persona | Demo account | Sees |
| --- | --- | --- |
| Doctor | Dr. Alicia Tan | Dashboard and Patients for one clinic at a time. |
| The Air Station team | Daniel Sim | Everything a doctor sees, for all clinics at once, plus machines in use and doctors on the panel on the dashboard, and the Doctors and Machines tabs. |

`user.persona` in `data/users.json` is `doctor` or `internal`; `useSession()` returns `isInternal`.

## Screens

| Route | File | What it shows |
| --- | --- | --- |
| `/v2` | `app/v2/page.js` | Login: email and password, a code sent to the mobile instead, forgot password. |
| `/v2/dashboard` | `app/v2/(app)/dashboard/` | New alerts banner, patients by journey stage, who is below the usage goal and why, who is waiting for a sleep test or on a trial. The Air Station team also sees machines in use and doctors on the panel. |
| `/v2/patients` | `app/v2/(app)/patients/` | One-line table: needs attention, stage, nights 4h+, next due (step, mask change or service). Fuzzy search across names, IDs, doctors, follow-ups and notes (`lib/search.js`), filter, export. |
| `/v2/patients/[id]` | `app/v2/(app)/patients/[id]/` | At a glance (diagnosis, time on CPAP, last 30 nights, next due), journey, then therapy, sleep test, reports and profile in tabs, with notes beside them (searchable). |
| `/v2/alerts` | `app/v2/(app)/alerts/` | Every alert for the chosen clinic, most severe first. Also in the bell (top bar) and as a banner on the dashboard when there are new ones (`lib/alerts.js`). |
| `/v2/doctors` | `app/v2/(app)/doctors/` | The Air Station team only. Doctors on the panel, their patients and access. Register a doctor or change what they can see. |
| `/v2/machines` | `app/v2/(app)/machines/` | The Air Station team only. The CPAP fleet: with patients, on trial loan, to collect, in stock, cleaning, being serviced. Needs attention (no data 3+ days, collect, service due). Give a spare to a patient due for a trial. |
| `/v2/settings` | `app/v2/(app)/settings/` | Name, email, mobile and password. |

Below 1056 px wide (where Carbon hides the header links) the app shows a "please use a desktop" screen (`app/layout.js`).

## Connecting real data

- `lib/data.js` is where screens get patient data from. Replace each function body with an API call and keep the return shape.
- `data/*.json` shows the expected shape of patients, clinics and users. Regenerate patients with `node scripts/generate-mock-data.mjs data/patients.json`.
- `notes` on a patient come from the clinic, The Air Station's clinical support team and sleep specialists (`org`). `followUp` is the latest cause and action for patients who need attention.
- `lib/session.js` is a fake session in `localStorage`. Swap it for real auth; screens only use `useSession()` / `useAppSession()`.
- Users belong to one or more clinics. The clinic switcher in the top bar decides which patients are shown. A real API should filter by clinic on the server.

## Design system

- IBM Carbon (`@carbon/react`, `@carbon/charts-react`), components used as is with their built-in sizes and variants.
- All system-level choices are in `app/carbon.scss`: Carbon's Gray 10 theme (grey page, white cards and tables) with the header and V1 side navigation in Carbon's dark theme, and a reduced type scale (14, 16, 20, 28 and 40 px; weights 400 and 600).
- **Colour comes from one palette** at the top of `app/carbon.scss`. Every Carbon colour token that carries brand or status colour (buttons, links, focus, selection, status icons, banners, charts, header, login panel) reads from it; no other file holds a colour value.
  - `$at-palette-brand`: the logo blue (#1D4ED8) and navy (#25346E), Carbon's status colours. Used by V2.
  - `$at-palette-mono`: **temporary** black and white, applied to V1 by `components/v1/Palette.js`. Delete that map and its rule to give V1 the brand colours; nothing else changes.
- App classes (`at-*`) in the same file are text roles and layout only, built from Carbon tokens. Approved exceptions: a pointer cursor on table rows that open a patient, and full-width buttons on the login form.
- Placeholder text is Carbon gray-70 (#525252) so it passes WCAG AA; table toolbar searches get the standard field bottom border (approved exception).
- Status has one meaning everywhere (`lib/status.js`, `components/StatusLabel.js`): act now, warning, coming up, good, each with its own Carbon icon. Always with words, never colour alone. Banners and confirmations are Carbon notifications.

## Quality check

The `atenvia-qa` skill (`.claude/skills/atenvia-qa/`) runs a static design-system and dead-code audit and a page-by-page browser check of both versions. See its `SKILL.md`.

## Open assumptions

- Compliance = 4 hours or more of use on at least 70% of nights.
- Device data comes from ResMed AirView and Löwenstein prisma CLOUD; sleep studies from Itamar WatchPAT and Somfit. Real availability depends on vendor APIs.
- Scheduling, device rental, patient logins, oral appliances and doctor incentives are out of scope for now.
- Share on the patient page is a placeholder.
- Patient statuses are still the five in the data (waiting for sleep test, trial, compliant, below goal, stopped). A proposal of 4–5 statuses is to come.
