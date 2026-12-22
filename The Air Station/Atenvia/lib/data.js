// Data layer (100 mock patients).
// Patient screens read patient data through these functions. To connect real APIs,
// replace the bodies below with fetch calls; the return shapes are the contract
// the UI expects (see /data/*.json for examples).

import patients from "@/data/patients.json";
import clinics from "@/data/clinics.json";
import { alertsOf } from "@/lib/alerts";
import { isBehind } from "@/lib/patient";
import { between, pick, seed } from "@/lib/clinical";
import { TODAY } from "@/lib/format";

// Lists (dashboard, patient list) don't need every night of CPAP data, so it's left out.
export async function getPatients({ clinicId } = {}) {
  const list = clinicId ? patients.filter((p) => p.clinicId === clinicId) : patients;
  return list.map(({ nights, ...p }) => p);
}

export async function getPatient(id) {
  return patients.find((p) => p.id === id) || null;
}

// Alerts for the bell, banner and /alerts, with just enough of each patient to show and filter.
export async function getAlerts() {
  return alertsOf(patients).map((a) => ({ ...a, p: { id: a.p.id, name: a.p.name, clinicId: a.p.clinicId } }));
}

// Per patient, what Doctors needs to count: clinic, referring doctor, needs attention.
export async function getDoctorCounts() {
  return patients.map((p) => ({
    clinicId: p.clinicId,
    doctor: p.referringDoctor,
    attention: ["non_compliant", "dropped_off"].includes(p.status) || isBehind(p),
  }));
}

// The Air Station's CPAP fleet: every machine with a patient (from the device clouds), plus
// spare units at each clinic. Spares are made up here; with real data they come from
// The Air Station's inventory (likely Zoho).
export async function getMachines() {
  const daysSince = (iso) => (iso ? Math.floor((TODAY - new Date(iso)) / 864e5) : null);

  const withPatients = patients
    .filter((p) => p.device)
    .map((p) => ({
      serial: p.device.serial,
      brand: p.device.brand,
      model: p.device.model,
      cloud: p.device.cloud,
      clinicId: p.clinicId,
      status: p.status === "trial" ? "On trial loan" : p.status === "dropped_off" ? "To collect" : "With patient",
      patient: { id: p.id, name: p.name, status: p.status },
      since: p.journey?.[3]?.date ?? null,
      lastData: p.lastSync,
      daysWithoutData: daysSince(p.lastSync),
      serviceDue: p.serviceDue,
    }));

  const r = seed("fleet");
  const models = [...new Map(withPatients.map((m) => [`${m.brand} ${m.model}`, m])).values()];
  const spares = Array.from({ length: 16 }, (_, i) => {
    const m = pick(r, models);
    const status = i < 9 ? "In stock" : i < 13 ? "Cleaning" : "Being serviced";
    const back = Math.round(between(r, 2, 40));
    return {
      serial: `${m.brand === "ResMed" ? "2321" : "LW"}S${String(4100 + i * 37)}`,
      brand: m.brand,
      model: m.model,
      cloud: m.cloud,
      clinicId: clinics[i % 3 === 2 ? 1 : 0].id, // two of every three at the first clinic
      status,
      patient: null,
      since: new Date(TODAY.getTime() - back * 864e5).toISOString().slice(0, 10),
      lastData: null,
      daysWithoutData: null,
      serviceDue: new Date(TODAY.getTime() + Math.round(between(r, -10, 300)) * 864e5).toISOString().slice(0, 10),
    };
  });

  // Patients due for a trial machine: sleep test booked, no machine yet.
  const waiting = patients
    .filter((p) => p.status === "awaiting_study" && p.studyBooking?.booked)
    .map((p) => ({ id: p.id, name: p.name, clinicId: p.clinicId }));

  return { machines: [...withPatients, ...spares], waiting };
}
