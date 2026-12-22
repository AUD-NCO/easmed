// The patient pathway (22 Dec 2026 dashboard review with Pam and Andrew): three groups in journey
// order, each with the CRM's stage names. The dashboard cards and the patient list tabs both use
// these, so a group means exactly the same thing everywhere.
//   Screening    questionnaire or consult, before a sleep test
//   Sleep study  sleep test booked or completed
//   Therapy      from the first CPAP consult to adoption or discontinuation
import { formatDate, num } from "@/lib/format";

export const GROUPS = [
  { id: "screening", label: "Screening", note: "Questionnaire or consult, before a sleep test", stages: ["Questionnaire", "Consult"] },
  { id: "sleep_study", label: "Sleep study", note: "Sleep test booked or completed", stages: ["Sleep test booked", "Sleep test completed"] },
  {
    id: "therapy",
    label: "Therapy",
    note: "From the first CPAP consult to adoption or discontinuation",
    stages: ["Pre-therapy consultation", "Trial booked", "Active therapy trial", "Pending decision", "Therapy adoption", "Therapy discontinuation"],
  },
];
const STAGES = GROUPS.flatMap((g) => g.stages);
const SEVERITIES = ["Normal", "Mild", "Moderate", "Severe"];

export const groupOf = (p) => GROUPS.find((g) => g.stages.includes(p.stage))?.id;
export const stageOrder = (p) => STAGES.indexOf(p.stage);

// Usage: nights with 4 hours or more, out of the last 30 (fewer early in a trial), × 100.
// From the CPAP machine, so only once a trial has started.
export const USAGE_INFO = "Nights with 4 hours or more of use, out of the last 30. 70% or more (21 nights) meets the goal.";
const usage = (p) => p.therapy?.compliancePct ?? null;

// Days of usage: The Air Station's follow-up calls during the trial, D+1 to D+24 (D = trial day).
const CHECKPOINTS = [24, 17, 3, 1];
const daysOfUsage = (p) => (p.stage === "Active therapy trial" ? CHECKPOINTS.find((d) => p.trialDay >= d) : null);

const studyDate = (p) => (p.stage === "Sleep test booked" ? p.studyBooking.date : p.diagnosis?.date ?? null);

// Marks for quick attention (Carbon status icon beside the words, never colour alone), only where a
// value needs a doctor's eye: severe or moderate sleep apnoea, usage below the 70% goal, AHI on CPAP
// above 5, and a screening still pending. Stages stay plain text: a stage says where a patient is,
// not whether something is wrong. On All, a quiet tag tells the groups apart (diagnosis vs therapy).
const severityTone = (p) => ({ Severe: "error", Moderate: "warning" })[p.diagnosis?.severity] ?? null;
const usageTone = (p) => (usage(p) != null && usage(p) < 70 ? "warning" : null);

// The columns for each group: what the cell shows (text), what it sorts by (sort) and, where it
// needs attention, its status tone (tone).
// "All" shows name, stage, sleep study severity, usage and who referred the patient.
const COLUMNS = {
  name: { header: "Patient", text: (p) => p.name, sort: (p) => p.name },
  stage: { header: "Stage", text: (p) => p.stage, sort: stageOrder },
  stageTagged: { header: "Stage", text: (p) => p.stage, sort: stageOrder, groupTag: true },
  status: { header: "Status", text: (p) => p.screening.status, sort: (p) => p.screening.status, tone: (p) => (p.screening.status === "Pending" ? "info" : null) },
  consultOn: { header: "Date of consultation", text: (p) => formatDate(p.screening.consultOn), sort: (p) => p.screening.consultOn },
  severity: { header: "Severity (AHI)", text: (p) => p.diagnosis?.severity ?? "—", sort: (p) => SEVERITIES.indexOf(p.diagnosis?.severity), tone: severityTone },
  baseline: { header: "Sleep study severity", text: (p) => p.diagnosis?.severity ?? "—", sort: (p) => SEVERITIES.indexOf(p.diagnosis?.severity), tone: severityTone },
  studyOn: { header: "Date of study", text: (p) => formatDate(studyDate(p)), sort: (p) => studyDate(p) ?? "" },
  days: { header: "Days of usage", text: (p) => (daysOfUsage(p) ? `D+${daysOfUsage(p)}` : "—"), sort: (p) => daysOfUsage(p) ?? -1 },
  usage: { header: "Usage (>4h)", info: USAGE_INFO, text: (p) => (usage(p) == null ? "—" : `${usage(p)}%`), sort: (p) => usage(p) ?? -1, tone: usageTone },
  ahi: { header: "AHI", text: (p) => (p.therapy?.avgAhi == null ? "—" : `${num(p.therapy.avgAhi)}/h`), sort: (p) => p.therapy?.avgAhi ?? -1, tone: (p) => (p.therapy?.avgAhi > 5 ? "warning" : null) },
  doctor: { header: "Referred by", text: (p) => p.referringDoctor, sort: (p) => p.referringDoctor },
};
const KEYS = {
  all: ["name", "stageTagged", "baseline", "usage", "doctor"],
  screening: ["name", "stage", "status", "consultOn", "doctor"],
  sleep_study: ["name", "stage", "severity", "studyOn", "doctor"],
  therapy: ["name", "stage", "days", "usage", "ahi"],
};
export const columnsOf = (group) => KEYS[group].map((key) => ({ key, ...COLUMNS[key] }));
