# Atenvia

The Air Station's second product: a desktop web app where clinics (doctors, nurses, sleep technologists) see their referred patients' sleep study results, CPAP therapy data and notes from The Air Station team.

This is a prototype built on the IBM Carbon Design System, in the Atenvia brand colours. It runs on mock JSON data so the front end team can rebuild it against real APIs.

Live prototype: <https://atenvia-app.vercel.app> (Vercel project `atenvia`; redeploy with `vercel --prod` from this folder). Links from when it lived under `/v2` redirect to the same pages.

An earlier direction (V1: left navigation, patient card and reports as tabs, in black and white) was retired on 22 Dec 2026. Its code is kept in git under the tag `atenvia-v1-archive`.

Fields the mock data doesn't have are made up from each patient's ID, so they're the same on every load: clinical ones (central AHI, P95 pressure, sleep study detail, hypnogram, heart rate) in `lib/clinical.js`, and personal ones (caregiver, medical history, address) in `lib/profile.js`.

## Run it

```bash
npm install
npm run dev      # http://localhost:4200
```

Log in with any well-formed email, or pick the demo doctor on the login screen. The password field is not checked.

## Two personas

| Persona | Demo account | Sees |
| --- | --- | --- |
| Doctor | Dr. Alicia Tan | Dashboard and Patients for one clinic at a time. No alerts or notifications (out of scope for version 1). |
| The Air Station team | Daniel Sim | Switched off on the login screen for now. Everything a doctor sees, for all clinics at once, plus alerts, machines in use and doctors on the panel, and the Doctors and Machines tabs. |

`user.persona` in `data/users.json` is `doctor` or `internal`; `useSession()` returns `isInternal`.

## The patient pathway

Patients are grouped the way the CRM (Zoho) names their stages (`lib/pathway.js`, from the 22 Dec 2026 review):

| Group | Stages |
| --- | --- |
| Screening | Questionnaire, Consult (status: Completed, Pending, Response) |
| Sleep study | Sleep test booked, Sleep test completed (severity: Normal, Mild, Moderate, Severe) |
| Therapy | Pre-therapy consultation, Trial booked, Active therapy trial, Pending decision, Therapy adoption, Therapy discontinuation |

Usage (>4h) is the share of the last 30 nights with 4 hours or more of use; 70% (21 of 30 nights) meets the goal. Days of usage is the trial's latest follow-up: D+1, D+3, D+17 or D+24.

## Screens

| Route | File | What it shows |
| --- | --- | --- |
| `/` | `app/page.js` | Login: email and password, a code sent to the mobile instead, forgot password. |
| `/dashboard` | `app/(app)/dashboard/` | Cards for Screening, Sleep study, Therapy, All and Compliance, then one table per group (its 5 most urgent patients, "See all" to Patients). The Air Station team also sees alerts, machines in use and doctors on the panel. |
| `/patients` | `app/(app)/patients/` | Tabs for Screening, Sleep study, Therapy and All, each with its own columns. Fuzzy search across names, IDs, doctors, follow-ups and notes (`lib/search.js`), date filters, export. |
| `/patients/[id]` | `app/(app)/patients/[id]/` | Summary (diagnosis, time on CPAP, usage, AHI, what's next) with the journey, then therapy, sleep test, reports and profile in tabs, with notes beside them (searchable). |
| `/alerts` | `app/(app)/alerts/` | The Air Station team only. Every alert for the chosen clinic, most severe first. Also in the bell (top bar) and as a banner on the dashboard (`lib/alerts.js`). |
| `/doctors` | `app/(app)/doctors/` | The Air Station team only. Doctors on the panel, their patients and access. Register a doctor or change what they can see. |
| `/machines` | `app/(app)/machines/` | The Air Station team only. The CPAP fleet: with patients, on trial loan, to collect, in stock, cleaning, being serviced. Give a spare to a patient due for a trial. |
| `/settings` | `app/(app)/settings/` | Name, email, mobile and password. |

Below 1056 px wide (where Carbon hides the header links) the app shows a "please use a desktop" screen (`app/layout.js`).

## Connecting real data

- `lib/data.js` is where screens get patient data from. Replace each function body with an API call and keep the return shape.
- `data/*.json` shows the expected shape of patients, clinics and users. `stage` on a patient is the CRM stage. Regenerate patients with `node scripts/generate-mock-data.mjs`.
- `notes` on a patient come from the clinic, The Air Station's clinical support team and sleep specialists (`org`). `followUp` is the latest cause and action for patients who need attention.
- `lib/session.js` is a fake session in `localStorage`. Swap it for real auth; screens only use `useSession()` / `useAppSession()`.
- Users belong to one or more clinics. The clinic switcher in the top bar decides which patients are shown. A real API should filter by clinic on the server.

## Design system

- IBM Carbon (`@carbon/react`, `@carbon/charts-react`), components used as is with their built-in sizes and variants.
- All system-level choices are in `app/carbon.scss`: Carbon's Gray 10 theme (grey page, white cards and tables) with the header in Carbon's dark theme, and a reduced type scale (14, 16, 20, 28 and 40 px; weights 400 and 600).
- **Colour comes from one palette** (`$at-palette-brand`) at the top of `app/carbon.scss`: the logo blue (#1D4ED8) and navy (#25346E), Carbon's status colours and the pathway group tags. Every Carbon colour token that carries brand or status colour (buttons, links, focus, selection, status icons, banners, tags, charts, header, login panel) reads from it; no other file holds a colour value.
- App classes (`at-*`) in the same file are text roles and layout only, built from Carbon tokens. Each override of a Carbon class sits under an "Approved exception" comment that says why.
- Status has one meaning everywhere (`lib/status.js`, `components/StatusLabel.js`): act now, warning, coming up, good, each with its own Carbon icon. Always with words, never colour alone. In the patient tables it marks only what needs a doctor's eye: severe or moderate sleep apnoea, usage below 70%, AHI above 5, a pending screening.

## Quality check

The `atenvia-qa` skill (`.claude/skills/atenvia-qa/`) runs a static design-system and dead-code audit, a production build and a page-by-page browser check. See its `SKILL.md`.

## Open assumptions

- Device data comes from ResMed AirView and Löwenstein prisma CLOUD; sleep studies from Itamar WatchPAT and Somfit. Real availability depends on vendor APIs.
- Scheduling, device rental, patient logins, oral appliances and doctor incentives are out of scope for now.
- Share on the patient page is a placeholder.
- Whether stage and status labels are a fixed list or free text from the source systems, and the unique patient ID across systems, are still open (22 Dec 2026 review).
