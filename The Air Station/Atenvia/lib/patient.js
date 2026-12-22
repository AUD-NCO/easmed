// Patient status helpers shared by the patient list and the patient page,
// so "Needs attention" means exactly the same thing everywhere.
import { TODAY } from "@/lib/format";

export const isBehind = (p) => p.status === "trial" && !!p.followUp;
// Sleep test done (moderate or severe sleep apnoea), CPAP trial not started yet (Dia, 22 Dec review).
// Not yet when the results are still to be gone through with the patient (stage "Sleep test completed").
export const isWaitingToStart = (p) => p.status === "awaiting_trial" && p.stage !== "Sleep test completed";
export const isOverdue = (d) => !!d && new Date(d) < TODAY;

// Everything that has a date: the next journey step, mask change and machine service.
export function dueItems(p) {
  const items = [];
  if (p.status === "awaiting_study") {
    if (p.studyBooking.booked) items.push({ date: p.studyBooking.date, label: p.studyBooking.type });
  } else if (p.status === "trial_ended") {
    // Trial unit returned: nothing more is due from The Air Station.
  } else {
    const step = p.journey.find((j) => !j.done && j.date);
    if (step) items.push({ date: step.date, label: step.stage });
  }
  if (p.maskChangeDue) items.push({ date: p.maskChangeDue, label: "Mask change" });
  if (p.serviceDue) items.push({ date: p.serviceDue, label: "Machine service" });
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

// The one thing that needs attention, most urgent first.
// "Below usage goal", not "Not compliant": doctors read compliance as keeping appointments
// (Dr Riane). The goal is 4 hours or more on 70% of nights, from the CPAP machine.
// AHI above 5 on CPAP also needs a doctor's eye (Dr Kugan).
export function flagOf(p) {
  if (p.status === "dropped_off") return "Stopped using CPAP";
  if (p.status === "non_compliant") return "Below usage goal";
  if (isBehind(p)) return "Behind goal";
  if (p.therapy && p.therapy.avgAhi > 5) return "AHI above 5";
  if (isWaitingToStart(p) && !p.trialBooking.booked) return "CPAP trial not booked";
  if (p.status === "awaiting_study" && !p.studyBooking.booked) return "Sleep test not booked";
  const late = dueItems(p).find((d) => isOverdue(d.date));
  return late ? `${late.label} overdue` : null;
}
