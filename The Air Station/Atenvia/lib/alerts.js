// Alerts: what needs someone's attention, most severe first. Used by the bell, the dashboard
// banner and the alerts page in both versions. With real data these come from the device clouds
// and The Air Station's follow-ups; keep the shape { id, p, severity, type, detail, at }.

import { TODAY } from "@/lib/format";
import { DAY } from "@/lib/clinical";


const SEVERITY_ORDER = { Critical: 0, Warning: 1, Information: 2 };

// notes: also raise "New note from The Air Station" (V2 only; V1 stays as reviewed on 22 Dec).
export function alertsOf(patients, { notes = false } = {}) {
  const out = [];
  for (const p of patients) {
    const t = p.therapy;
    const at = p.followUp?.updatedAt || p.lastSync || `${p.referredOn}T02:00:00.000Z`;
    if (p.status === "dropped_off") {
      out.push({ id: `${p.id}-drop`, p, severity: "Critical", type: "Stopped using CPAP", detail: `No use since ${new Date(p.lastSync).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}. ${p.followUp?.cause ?? ""}`.trim(), at });
    }
    if (p.status === "non_compliant") {
      out.push({ id: `${p.id}-usage`, p, severity: "Critical", type: "Below usage goal", detail: `4h or more on ${t.compliancePct}% of the last 30 nights. Goal: 70% of nights.`, at });
    }
    if (t && t.avgAhi > 5 && p.status !== "dropped_off") {
      out.push({ id: `${p.id}-ahi`, p, severity: "Critical", type: "AHI above 5", detail: `Average AHI on CPAP ${t.avgAhi} events per hour over the last 30 nights.`, at: p.lastSync });
    }
    const leakLimit = p.device?.brand === "ResMed" ? 24 : 40;
    if (t && t.leak95 > leakLimit && p.status !== "dropped_off") {
      out.push({ id: `${p.id}-leak`, p, severity: "Warning", type: "High mask leak", detail: `Leak (95th percentile) ${t.leak95} L/min. Limit for ${p.device.brand}: ${leakLimit} L/min.`, at: p.lastSync });
    }
    if (p.status === "trial" && p.followUp) {
      out.push({ id: `${p.id}-trial`, p, severity: "Warning", type: "Trial behind goal", detail: `Trial day ${p.trialDay} of 30. ${p.followUp.cause}.`, at });
    }
    if (p.status === "awaiting_trial" && !p.trialBooking?.booked) {
      out.push({ id: `${p.id}-start`, p, severity: p.diagnosis.severity === "Severe" ? "Warning" : "Information", type: "CPAP trial not booked", detail: `${p.diagnosis.severity} sleep apnoea, AHI ${p.diagnosis.ahi}. Sleep test ${Math.round((TODAY - new Date(p.diagnosis.date)) / DAY)} days ago.`, at: `${p.diagnosis.date}T02:00:00.000Z` });
    }
    // A note from The Air Station, so the doctor knows without opening every patient (Andrew, 22 Dec
    // review). Opens the patient at that note. Doctor login only: see components/AppShell.js.
    for (const n of notes ? p.notes || [] : []) {
      if (n.org !== "The Air Station" || (TODAY - new Date(n.date)) / DAY > 7) continue;
      out.push({ id: `${p.id}-note-${n.id}`, p, severity: "Information", type: "New note from The Air Station", detail: `${n.author}: ${n.body.length > 90 ? `${n.body.slice(0, 90).trimEnd()}…` : n.body}`, at: n.date, noteId: n.id, forDoctors: true });
    }
    if (p.status === "awaiting_study" && !p.studyBooking?.booked) {
      out.push({ id: `${p.id}-study`, p, severity: "Information", type: "Sleep test not booked", detail: `Referred ${Math.round((TODAY - new Date(p.referredOn)) / DAY)} days ago.`, at: `${p.referredOn}T02:00:00.000Z` });
    }
  }
  return out.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.at.localeCompare(a.at));
}

// Where an alert opens: the patient, on the part of the page the alert is about.
export function alertHref(a) {
  const base = `/v2/patients/${a.p.id}`;
  if (a.noteId) return `${base}?note=${encodeURIComponent(a.noteId)}`;
  if (a.type === "Sleep test not booked") return `${base}?tab=profile`;
  if (a.type === "CPAP trial not booked") return `${base}?tab=sleep`;
  return `${base}?tab=therapy`;
}
