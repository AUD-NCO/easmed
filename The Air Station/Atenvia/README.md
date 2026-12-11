# Atenvia

The Air Station's second product: a desktop web app where clinics (doctors, nurses, sleep technologists) see their referred patients' sleep study results, CPAP therapy data and notes from The Air Station team.

This is a prototype built on the IBM Carbon Design System, in black and white. It runs on mock JSON data so the front end team can rebuild it against real APIs.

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
| `/` | `app/page.js` | Login: email and password, a code sent to the mobile instead, forgot password. |
| `/dashboard` | `app/(app)/dashboard/` | Patients by journey stage, who is not compliant and why, who is waiting for a sleep test or on a trial. |
| `/patients` | `app/(app)/patients/` | One-line table: needs attention, stage, nights 4h+, next due (step, mask change or service). Search, filter, export. |
| `/patients/[id]` | `app/(app)/patients/[id]/` | Journey, then therapy, sleep test, reports and profile in tabs, with notes beside them. |

Below 1024 px wide the app shows a "please use a desktop" screen (`app/layout.js`).

## Connecting real data

- `lib/data.js` is where screens get patient data from. Replace each function body with an API call and keep the return shape.
- `data/*.json` shows the expected shape of patients, clinics and users. Regenerate patients with `node scripts/generate-mock-data.mjs data/patients.json`.
- `notes` on a patient come from the clinic, The Air Station's clinical support team and sleep specialists (`org`). `followUp` is the latest cause and action for patients who need attention.
- `lib/session.js` is a fake session in `localStorage`. Swap it for real auth; screens only use `useSession()` / `useAppSession()`.
- Users belong to one or more clinics. The clinic switcher in the top bar decides which patients are shown. A real API should filter by clinic on the server.

## Design system

- IBM Carbon (`@carbon/react`, `@carbon/charts-react`), components used as is with their built-in sizes and variants.
- All system-level choices are in `app/carbon.scss`: Carbon's white theme with its grey surfaces a step lighter, ink (black) in place of blue, and a reduced type scale (14, 16, 20, 28 and 40 px; weights 400 and 600).
- App classes (`at-*`) in the same file are text roles and layout only, built from Carbon tokens. Approved exceptions: a pointer cursor on table rows that open a patient, and full-width buttons on the login form.
- Status is shown with a label (grey tag), never colour alone.

## Open assumptions

- Compliance = 4 hours or more of use on at least 70% of nights.
- Device data comes from ResMed AirView and Löwenstein prisma CLOUD; sleep studies from Itamar WatchPAT and Somfit. Real availability depends on vendor APIs.
- Scheduling, device rental, patient logins, oral appliances and doctor incentives are out of scope for now.
- Share on the patient page and Settings in the account menu are placeholders.
