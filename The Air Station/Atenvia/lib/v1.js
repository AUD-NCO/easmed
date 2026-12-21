// V1 prototype data. V1 follows an earlier screen direction (patient card, sleep report,
// CPAP report, clinical notes, alerts), which needs more fields than data/patients.json has.
// The V1-only extras (files) are made up here from each patient's id.
// Extras shared with V2 live in lib/clinical.js and lib/profile.js.

import { addDays, between, pick, round1, seed } from "@/lib/clinical";

// Shared clinical helpers, re-exported so V1 screens import from one place.
export { alertsOf } from "@/lib/alerts";
export { profileOf } from "@/lib/profile";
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

const STAFF = ["Daniel Sim", "Rachel Koh", "Michelle Ang"];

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
