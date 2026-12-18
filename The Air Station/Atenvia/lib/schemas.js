// The data contract: one Zod schema for every shape the screens read. A real API has to return
// exactly this, so a missing or renamed field fails here instead of showing as a blank on screen.
// lib/data.js checks what it returns; `npm run check:data` checks the mock files and lib/clinical.js.
// Which fields have a real source, and which don't: docs/data-fields.md.

import { z } from "zod";

const id = z.string().min(1);
const day = z.iso.date(); // calendar day, "2026-12-06"
const instant = z.iso.datetime({ offset: true });
const amount = z.number().nonnegative();
const percent = z.number().min(0).max(100);

const CpapCloud = z.enum(["AirView", "prisma CLOUD"]);
const StudyVendor = z.enum(["Somfit", "Itamar WatchPAT", "Hospital sleep lab"]);
const StudyType = z.enum(["Home sleep test", "In-lab polysomnography"]);
const Severity = z.enum(["Normal", "Mild", "Moderate", "Severe"]);
const PatientStatus = z.enum(["awaiting_study", "trial", "compliant", "non_compliant", "dropped_off"]);

/* ---------- People and clinics ---------- */

export const Clinic = z.strictObject({ id, name: z.string(), type: z.string(), country: z.string() });

export const Doctor = z.strictObject({
  id,
  name: z.string(),
  specialty: z.string(),
  clinicIds: z.array(id).min(1),
  email: z.email(),
  phone: z.string(),
  access: z.enum(["own", "clinic"]),
  canWriteNotes: z.boolean(),
  status: z.enum(["Active", "Invited"]),
  lastLogin: instant.nullable(),
});

export const User = z.strictObject({
  id,
  name: z.string(),
  persona: z.enum(["doctor", "internal"]),
  role: z.string(),
  email: z.email(),
  phone: z.string(),
  clinicIds: z.array(id).min(1),
});

/* ---------- Patient ---------- */

// hours 0 = machine reported no use. A night the machine sent nothing for is left out of the list.
const Night = z.strictObject({ date: day, hours: amount.max(24), ahi: amount.nullable(), leak: amount.nullable() });

const Device = z.strictObject({ brand: z.enum(["ResMed", "Löwenstein"]), model: z.string(), cloud: CpapCloud, serial: id });

const Mask = z.strictObject({ type: z.string(), model: z.string(), size: z.string() });

const Diagnosis = z.strictObject({
  studyType: StudyType,
  vendor: StudyVendor,
  date: day,
  ahi: amount,
  odi: amount.nullable(),
  lowestSpo2: percent.nullable(),
  totalSleepHrs: amount.nullable(),
  severity: Severity,
});

const Therapy = z.strictObject({
  periodDays: z.int().positive(),
  daysUsed: z.int().nonnegative(),
  daysOver4h: z.int().nonnegative(),
  compliancePct: percent,
  avgUsageHrs: amount.nullable(),
  avgAhi: amount.nullable(),
  leak95: amount.nullable(),
  pressure95: amount.nullable(),
  pressureRange: z.string().nullable(),
  lastNight: Night,
});

const StudyBooking = z.discriminatedUnion("booked", [
  z.strictObject({ booked: z.literal(true), date: day, type: StudyType, vendor: StudyVendor }),
  z.strictObject({ booked: z.literal(false), note: z.string(), type: StudyType }),
]);

const Note = z.strictObject({
  id,
  author: z.string(),
  org: z.enum(["Clinic", "The Air Station", "Sleep specialist"]),
  role: z.string(),
  date: instant,
  body: z.string(),
  attachment: z.string().optional(),
});

const Report = z.strictObject({
  id,
  kind: z.enum(["Sleep study", "CPAP"]),
  title: z.string(),
  source: z.union([CpapCloud, StudyVendor]),
  date: day,
  format: z.literal("PDF"),
});

export const Patient = z.strictObject({
  id,
  name: z.string().min(1),
  sex: z.enum(["M", "F"]).nullable(), // null: not recorded
  age: z.int().nonnegative(),
  dob: day,
  phone: z.string().nullable(),
  email: z.email().nullable(),
  clinicId: id,
  referringDoctor: z.string(),
  referredOn: day,
  status: PatientStatus,
  trialDay: z.int().nonnegative().nullable(),
  device: Device.nullable(),
  mask: Mask.nullable(),
  diagnosis: Diagnosis.nullable(),
  therapy: Therapy.nullable(),
  nights: z.array(Night),
  lastSync: instant.nullable(), // when the machine last sent data, not when the app last checked
  journey: z.array(z.strictObject({ stage: z.string(), date: day.nullable(), done: z.boolean() })).length(9),
  followUp: z.strictObject({ cause: z.string(), action: z.string(), updatedAt: instant, by: z.string() }).nullable(),
  studyBooking: StudyBooking.nullable(),
  maskChangeDue: day.nullable(),
  serviceDue: day.nullable(),
  notes: z.array(Note),
  reports: z.array(Report),
});

// Lists leave out the nights.
export const PatientListItem = Patient.omit({ nights: true });

/* ---------- What lib/data.js works out from patients ---------- */

export const Alert = z.strictObject({
  id,
  p: z.strictObject({ id, name: z.string(), clinicId: id }),
  severity: z.enum(["Critical", "Warning", "Information"]),
  type: z.string(),
  detail: z.string(),
  at: instant,
});

export const DoctorCount = z.strictObject({ clinicId: id, doctor: z.string(), attention: z.boolean() });

const Machine = z.strictObject({
  serial: id,
  brand: Device.shape.brand,
  model: z.string(),
  cloud: CpapCloud,
  clinicId: id,
  status: z.enum(["On trial loan", "To collect", "With patient", "In stock", "Cleaning", "Being serviced"]),
  patient: z.strictObject({ id, name: z.string(), status: PatientStatus }).nullable(),
  since: day.nullable(),
  lastData: instant.nullable(),
  daysWithoutData: z.int().nullable(),
  serviceDue: day.nullable(),
});

export const Fleet = z.strictObject({
  machines: z.array(Machine),
  waiting: z.array(z.strictObject({ id, name: z.string(), clinicId: id })),
});

/* ---------- Clinical detail (lib/clinical.js) ---------- */

export const TherapyNight = Night.extend({ cahi: amount.nullable(), p95: amount.nullable() });

export const SleepStudy = z.strictObject({
  type: z.string(),
  vendor: StudyVendor,
  date: day,
  start: z.iso.time({ precision: -1 }),
  end: z.iso.time({ precision: -1 }),
  studyHrs: amount,
  tst: amount,
  efficiency: percent,
  latencyMin: amount,
  ahi: amount,
  odi: amount.nullable(),
  remAhi: amount.nullable(),
  severity: Severity,
  spo2Mean: percent.nullable(),
  spo2Lowest: percent.nullable(),
  t90: percent.nullable(), // % of sleep time, not minutes
  pulseMean: amount.nullable(),
  pulseMin: amount.nullable(),
  pulseMax: amount.nullable(),
  stages: z.strictObject({ rem: percent, light: percent, deep: percent }), // light = N1 + N2, deep = N3
  positions: z.array(z.strictObject({ name: z.enum(["Supine", "Non-supine"]), mins: amount, pct: percent, ahi: amount })).length(2),
});

/* ---------- V1 only (lib/v1.js) ---------- */

export const PatientProfile = z.strictObject({ address: z.string(), language: z.string(), height: amount, history: z.string() });

export const PatientFile = z.strictObject({ id, name: z.string(), size: z.string(), by: z.string(), date: day });
