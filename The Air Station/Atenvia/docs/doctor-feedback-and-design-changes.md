# Atenvia: doctor feedback and design changes

**Who we heard from:** four doctors tested Fadhli's prototype in 2026.

- **Dr Shaun**, ENT, Singapore
- **Dr Lee Chuen Peng**, Respiratory, Singapore
- **Dr Riane**, Neurology, Indonesia
- **Dr Kugan**, ENT, Malaysia

**The versions in this document**

- **Fadhli's design:** the screens the work started from
- **V1:** Fadhli's direction, updated with the doctors' feedback
- **V2:** the current design

---

## 1. What the doctors told us

### Key highlights

- **Show me who needs help.** Averages hide the patients who are struggling.
- **Follow the order I think in.** Is the patient using the machine? Is it working? If not, why?
- **Numbers first.** Charts come after, and an AI summary should never come first.
- **Keep it familiar.** Doctors know AirView, Care Orchestrator and WatchPAT, and don't want to relearn how to read a report.
- **Give me clinical depth.** Central AHI, hypnogram, heart rate and hypoxic burden were missing.
- **Keep notes simple and private.** No @ or # codes, and be clear about who can read them.

### What already worked in Fadhli's design

- The alert panel, with its detailed patient cards (Dr Riane)
- Clear key metrics and device details (Dr Riane)

### What needed to change

- **Dashboard:** led with averages and totals. It needed to lead with patients who need attention.
- **Alert banner:** could not be clicked. It needed to open the alerts.
- **"Compliance":** can be read as attending appointments. It needed a clear usage rule.
- **Reports:** opened with a long AI summary. They needed to open with status and numbers.
- **Search:** included device models, which would return hundreds of patients. It needed to focus on the patient.
- **Notes:** relied on @ and # codes. They needed to be plain text.

---

## 2. Feedback → what changed in the current design (V2)

### Dashboard and alerts

- **Highlight patients who are struggling, not averages** (Dr Kugan)
  → "Below the usage goal" is the first table. AHI above 5 raises an alert.
- **Show why patients drop out: clinical or operational** (Dr Riane)
  → That table has "Reason" and "Clinical or operational" columns.
- **Define "compliance"** (Dr Riane)
  → Now "usage goal": 4+ hours a night, on 70% of the last 30 nights.
- **Make the alert banner clickable** (Dr Riane)
  → "Review alerts" opens a full alerts page, most severe first.

### Finding patients

- **Start with my own patients** (Dr Riane)
  → The list opens on the doctor's own referrals and remembers their choice.
- **Don't search by device model** (Dr Riane)
  → Search covers names, IDs, doctors and notes, and allows typos.
- **Make "Forgot password" easy to find** (Dr Riane)
  → It is on the login screen.

### CPAP therapy

- **Usage, then AHI, then pressure and leak** (Dr Shaun)
  → The numbers follow this order.
- **Device settings at the top, label beside value** (Dr Shaun, Dr Lee)
  → Done, at the top of the Therapy tab.
- **Label pressure as P95 and show the set range** (Dr Lee, Dr Shaun)
  → Both are shown together, and the range is marked on the chart.
- **Show central AHI separately** (Dr Riane)
  → It has its own number in the therapy and sleep test tabs.
- **Bar charts, with a benchmark line for AHI** (Dr Shaun, Dr Lee)
  → Nightly bar charts, with a goal line at AHI 5.

### Sleep test

- **Check the study is valid first** (Dr Shaun)
  → Three steps: 1) is it valid, 2) breathing events, 3) oxygen, heart rate and sleep stages.
- **Add the missing clinical data** (Dr Riane, Dr Kugan)
  → Added hypnogram, heart rate chart, REM AHI and hypoxic burden. Sleep efficiency now sits in step 1.

### Notes and summary

- **Remove @ and # codes** (Dr Shaun, Dr Riane)
  → Notes are plain text.
- **Notes must not cover the data** (Dr Shaun)
  → Notes sit beside the reports, so doctors can read and type together.
- **Replace long summaries with a quick view** (Dr Kugan)
  → "At a glance" shows diagnosis, time on CPAP, last 30 nights, AHI and what's next.

---

## 3. What is still open, and why

### Partly done

- **Tables before charts** (Dr Lee)
  - Key numbers come first and a nightly table is one click away, but charts open by default.
- **AHI bars coloured by severity** (Dr Lee)
  - We use a goal line and a written severity label, so meaning never depends on colour alone.
- **Match the WatchPAT report layout** (Dr Shaun)
  - We follow his reading order, not the exact visual layout.
- **Infographic with compliance trends** (Dr Kugan)
  - The quick view uses numbers and words. Usage over time is in the Therapy charts.
- **Dropout reasons across the whole programme** (Dr Riane)
  - Reasons show per patient. There is no overall breakdown or adverse event report yet.
- **Data privacy** (Dr Kugan)
  - The note box says who can read a note. Hospitals will also need formal data protection proof, which is a policy and legal task.

### Not done yet

- **Breath-by-breath waveforms** (Dr Lee)
  - Deferred. It is a large feature and depends on the device data we can access.
  - Worth an early decision: it matters a lot to Dr Lee, a key referring doctor.
- **Adding patient metrics to a note in everyday language** (Dr Riane)
  - We removed the codes but have not built a replacement in V2.

### To confirm

- The prototype uses sample data. What we can show for real depends on access to ResMed, Löwenstein, Itamar and Somfit data.

---

## 4. How the design has evolved

| Area | Fadhli's design | V1 | V2 (current) |
| --- | --- | --- | --- |
| **Focus** | Overview of clinic data | Same structure, with doctor feedback | Who needs help, and what to do next |
| **Users** | Doctors | Doctors | Doctors and The Air Station team |
| **Navigation** | Left menu | Left menu | Top bar, more room for data |
| **Dashboard** | Averages, totals and two charts | Adds a "needs attention" table | Patient counts and priority lists, no trend charts |
| **Patient list** | Stage, therapy, date, location | Adds "needs attention" and "my patients" | Adds nights on target and what's due next |
| **Search** | Patients, devices, models | Name or ID | Names, doctors and notes, allows typos |
| **Patient page** | Four tabs, opens on personal details | Same four tabs | Opens on summary, journey and therapy |
| **Reports** | AI summary first | Numbers first, summary last | Numbers first, no AI summary |
| **Notes** | Separate tab, @ and # codes | Separate tab, plain text | Always beside the data |

### New in V2

- **Patient journey:** referral → sleep test → trial → review → long-term CPAP
- **What's due next:** next step, mask change or machine service
- **The Air Station team login:** all clinics in one view
- **Doctors page:** register doctors and set what they can see
- **Machines page:** where each machine is, and which need collecting or servicing

### In Fadhli's design, not in V2 today

- "Copy summary" for hospital records (kept in V1)
- Body position table in the sleep report (kept in V1)
- Caregiver details, medical history and replies to notes (kept in V1)

---

## 5. Decisions we need

1. Are waveforms needed for launch, or a later phase?
2. Which device data can we access, and when?
3. Who owns data protection approval for hospitals?
4. Should "Copy summary" and the body position table come back in V2?
