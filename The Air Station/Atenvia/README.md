# Atenvia

The Air Station's second product: a desktop web app where clinics (doctors, nurses, sleep technologists) see their referred patients' sleep study results, CPAP therapy data and notes from The Air Station team.

This is a black and white wireframe prototype. It runs on mock JSON data so the front end team can rebuild it against real APIs.

Live prototype: https://atenvia-mu.vercel.app (Vercel project `atenvia`; redeploy with `vercel --prod` from this folder).

## Run it

```bash
npm install
npm run dev      # http://localhost:4200
```

Any demo account on the login screen works. The password field is not checked.

## Screens

| Route | File | What it shows |
| --- | --- | --- |
| `/` | `app/page.js` | Login. Two panels: form on the left, image on the right. |
| `/dashboard` | `app/(app)/dashboard/` | Patients needing attention, trials in progress, latest notes. |
| `/patients` | `app/(app)/patients/` | Sortable, filterable patient table. |
| `/patients/[id]` | `app/(app)/patients/[id]/` | Patient details: therapy, sleep study, reports, notes, journey. |

Below 1024 px wide the app shows a "please use a desktop" screen (`app/layout.js`).

## Connecting real data

- `lib/data.js` is the only place screens get data from. Replace each function body with an API call and keep the return shape.
- `data/*.json` shows the expected shape of patients, clinics and users. Regenerate patients with `node scripts/generate-mock-data.mjs data/patients.json`.
- `followUp` on a patient is the short cause / action summary The Air Station's clinical support team would write for patients who need attention.
- `lib/session.js` is a fake session in `localStorage`. Swap it for real auth; screens only use `useSession()` / `useAppSession()`.
- Users belong to one or more clinics. The clinic switcher in the top bar decides which patients are shown. A real API should filter by clinic on the server.

## Design rules (for the design system later)

- Tokens are CSS variables at the top of `app/globals.css`.
- Black, white and greys only. Status is shown with shape and label, not colour.
- One typeface, six text sizes, sentence case everywhere. No uppercase.
- Patient page: stable facts sit in the header card, data that changes nightly sits in the data card with a "last data" time, and the timeline (journey and notes) is always open on the right.
- Lead with the answer: a plain headline ("Below goal"), the likely cause and who is handling it, then flagged metrics, then the chart as evidence.

## Open assumptions

- Compliance = 4 hours or more of use on at least 70% of nights.
- Flags on the Therapy tab: average use under 4h is low, AHI on CPAP 5–10 is borderline and 10+ is high, 95th percentile mask leak over 24 L/min is high. Confirm with The Air Station.
- Device data comes from ResMed AirView and Löwenstein prisma CLOUD; sleep studies from Itamar WatchPAT and Somfit. Real availability depends on vendor APIs.
- Hypnogram is a placeholder until a vendor provides sleep-stage data.
- Scheduling, device rental and patient logins are out of scope for now.
