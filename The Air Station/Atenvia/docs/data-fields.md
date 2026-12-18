# Data fields: what has a source and what doesn't

Checked 18 December 2026 against the three planned sources: The Air Station's CRM (Singapore), prisma CLOUD for Löwenstein machines, and Somfit for home sleep tests. Every shape is defined in `lib/schemas.js`.

## 1. Removed: no source

None of these arrive as data. Doctors asked for some of them, so they're worth raising with the vendors. The full sleep test PDF may still show them.

| Field | Was shown on | Now |
| --- | --- | --- |
| Hypnogram | Sleep test | Removed. The share of sleep in each stage stays. |
| Heart rate through the night | Sleep test | Removed. Average, lowest and highest stay. |
| Hypoxic burden | Sleep test | Removed. Time below 90% stays. |
| RDI | Sleep test | Removed |
| Central AHI from the sleep test | Sleep test | Removed until the vendor confirms the value is real. Central AHI on CPAP stays. |
| Weight, BMI, citizenship, caregiver | V1 patient card | Removed. Bring back only if Atenvia collects them. |

## 2. Remapped in this change

| Field | Before | Now |
| --- | --- | --- |
| Body position | Supine, prone, right, left, non-supine | Supine and non-supine |
| `sex` | M or F | M, F or not recorded |
| Phone, email, oxygen and heart rate values | Always filled | Can be empty; screens show "—" |
| Sleep stages | Undefined | Light = N1 + N2, deep = N3, as a share of sleep time |
| `lastSync` | Unclear | When the machine last sent data, not when Atenvia last checked. The "no data" flag depends on it. |

## 3. Still to remap: needs a decision

The screens are unchanged for these.

| Field | Problem | Suggested change | Who decides |
| --- | --- | --- | --- |
| `status` | No single source. It mixes a CRM stage with a usage result. | Store the stage, work out "below goal" from nights | Design, The Air Station |
| `status`: tested, no machine yet | Fits none of the five statuses | Add "Waiting for trial" | Design |
| `status`: waiting for sleep test, `studyBooking` | The CRM pipeline starts after the test | Keep bookings in Atenvia, or add a CRM stage | The Air Station |
| `trialDay` "of 30", trial review date | Trials are not always 30 days | Add a trial length to each patient | The Air Station |
| Mask fitting date | No date field found | Use the trial start date, or record it | The Air Station |
| `referredOn` | No clear referral date | Confirm which date to use | The Air Station |
| `maskChangeDue`, `serviceDue` | No source found. The mock uses 182 and 365 days. | Calculate from the start date once the intervals are agreed | The Air Station |
| Severity and `diagnosis.ahi` | Home tests report an index at 3% and at 4%. The choice can change the severity. | Pick one and label it | The Air Station clinical team |
| `referringDoctor` | A name. Access rules can't depend on a name. | Use the doctor's ID | Engineering |
| `mask` type, model, size | Arrives as one value | Lookup table | Engineering |
| `therapy.compliancePct` | A night with no data is not a night of no use | Agree whether it counts against the goal | The Air Station clinical team |
| `device.serial` | The mock's `LW…` format is made up | Accept any text | Engineering |
| Machines in stock, cleaning, being serviced | Source not confirmed | Wait for loan unit records | The Air Station |
| Consent form and referral letter (V1 files) | No source found | Needs upload in Atenvia | Product |

## 4. No connection yet

- **ResMed AirView:** nightly use, AHI, leak and pressure for ResMed machines. A link out to AirView is the fallback.
- **Itamar WatchPAT and hospital sleep labs:** results have to be entered by hand or read from the PDF.
