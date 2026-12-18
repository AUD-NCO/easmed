// V1 prototype data. V1 follows an earlier screen direction (patient card, sleep report,
// CPAP report, clinical notes, alerts), which needs more fields than data/patients.json has.
// The V1-only extras (patient card, files, alerts) are made up here from each patient's id.
// Clinical extras shared with V2 live in lib/clinical.js.

import { addDays, between, pick, round1, seed } from "@/lib/clinical";

// Shared clinical helpers, re-exported so V1 screens import from one place.
export { alertsOf } from "@/lib/alerts";
export {
  STAGE_NAMES,
  USAGE_GOAL,
  addDays,
  ahiSeverity,
  isoToday,
  nightsOf,
  pressureRange,
  reasonOf,
  sleepStudyOf,
  usagePctOn,
} from "@/lib/clinical";

/* ---------- V1 stage names and attention flags ---------- */

// Stage names in the V1 direction: Screening → Diagnose → PAP trial → Compliance (long-term CPAP).
export function stageOf(p) {
  if (p.status === "awaiting_study") return p.studyBooking?.booked ? "Diagnose" : "Screening";
  if (p.status === "trial") return "PAP trial";
  return "Compliance";
}
export const STAGES = ["Screening", "Diagnose", "PAP trial", "Compliance"];

export function attentionOf(p) {
  if (p.status === "dropped_off") return "Stopped using CPAP";
  if (p.status === "non_compliant") return "Below usage goal";
  if (p.status === "trial" && p.followUp) return "Trial behind goal";
  if ((p.therapy?.avgAhi ?? 0) > 5) return "AHI above 5";
  if (p.status === "awaiting_study" && !p.studyBooking?.booked) return "Sleep test not booked";
  return null;
}

/* ---------- Patient card extras ---------- */

const STREETS = ["Orchard Road", "Bukit Timah Road", "Tampines Street 21", "Ang Mo Kio Avenue 3", "Jurong West Street 52", "Toa Payoh Lorong 1", "Bedok North Avenue 2", "Clementi Avenue 4"];
const STAFF = ["Daniel Sim", "Rachel Koh", "Michelle Ang"];
const HISTORY = [
  "Hypertension, loud snoring reported by spouse",
  "Type 2 diabetes, hypertension",
  "High cholesterol, daytime sleepiness",
  "Atrial fibrillation, morning headaches",
  "Obesity, gastric reflux",
  "No significant history, witnessed pauses in breathing",
];

export function profileOf(p) {
  const r = seed(`${p.id}-profile`);
  const height = Math.round(between(r, p.sex === "M" ? 162 : 150, p.sex === "M" ? 182 : 168));
  const bmi = round1(between(r, 23, 34));
  const weight = Math.round((bmi * height * height) / 10000);
  const surname = p.name.split(" ")[0];
  const malay = /binte|bin |Muhammad|Nur |Siti/.test(p.name);
  const indian = /Kumar|Nair|Shankar|Rajesh|Priya|Ravi/.test(p.name);
  const unit = `#${String(Math.floor(between(r, 2, 20))).padStart(2, "0")}-${String(Math.floor(between(r, 10, 120))).padStart(2, "0")}`;
  const block = Math.floor(between(r, 1, 600));
  const address = `${block} ${pick(r, STREETS)}, ${unit}, Singapore ${Math.floor(between(r, 100000, 829999))}`;
  return {
    address,
    citizenship: r() > 0.2 ? "Singapore citizen" : "Permanent resident",
    language: malay ? "Malay" : indian ? (r() > 0.5 ? "English" : "Tamil") : r() > 0.4 ? "English" : "Mandarin",
    height,
    weight,
    bmi,
    history: pick(r, HISTORY),
    caregiver: r() > 0.25
      ? { name: `${malay || indian ? pick(r, ["Aminah", "Kavitha", "Farid", "Suresh"]) : surname + " " + pick(r, ["Mei Hua", "Wei Jie", "Li Ting", "Jun Kai"])}`, relation: pick(r, ["Spouse", "Daughter", "Son"]), phone: `+65 9${Math.floor(between(r, 1000000, 9999999))}`, address }
      : null,
  };
}

export function filesOf(p) {
  const r = seed(`${p.id}-files`);
  const fromReports = (p.reports || []).map((rep) => ({
    id: rep.id,
    name: `${rep.title.replace(/[^A-Za-z0-9]+/g, "_").replace(/_$/, "")}_${rep.date}.pdf`,
    size: `${round1(between(r, 0.4, 3.2))} MB`,
    by: rep.source === "AirView" || rep.source === "prisma CLOUD" ? `${rep.source} (automatic)` : pick(r, STAFF),
    date: rep.date,
  }));
  return [
    ...fromReports,
    { id: `${p.id}-consent`, name: "Patient_consent_form.pdf", size: `${Math.round(between(r, 200, 600))} KB`, by: pick(r, STAFF), date: addDays(p.referredOn, 1) },
    { id: `${p.id}-referral`, name: "Referral_letter.pdf", size: `${Math.round(between(r, 150, 400))} KB`, by: p.referringDoctor, date: p.referredOn },
  ].sort((a, b) => b.date.localeCompare(a.date));
}
