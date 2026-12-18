// Clinical numbers the mock data doesn't carry yet: central AHI and P95 pressure per night,
// sleep study detail (RDI, central and REM AHI, oxygen, heart rate, stages, hypnogram),
// and why a patient fell behind. Made up from each patient's id, so they stay the same on
// every load. Used by V1 and V2. With real APIs these come from AirView, prisma CLOUD,
// WatchPAT and Somfit; replace the function bodies and keep the shapes.

import { TODAY } from "@/lib/format";

/* ---------- Seeded random numbers, one stream per patient ---------- */

export function seed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
export const between = (r, a, b) => a + (b - a) * r();
export const round1 = (v) => Math.round(v * 10) / 10;
export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

export const DAY = 864e5;
export const addDays = (iso, n) => new Date(new Date(iso).getTime() + n * DAY).toISOString().slice(0, 10);
export const isoToday = TODAY.toISOString().slice(0, 10);

/* ---------- Definitions ---------- */

// Usage goal (what doctors often call "compliance"): 4 hours or more on at least 70% of nights, last 30 nights.
export const USAGE_GOAL = { hours: 4, pct: 70, nights: 30 };

export function ahiSeverity(ahi) {
  if (ahi == null) return "—";
  if (ahi < 5) return "Normal";
  if (ahi < 15) return "Mild";
  if (ahi < 30) return "Moderate";
  return "Severe";
}

// Why a patient stopped or fell behind: a reason category, and whether it's clinical or operational.
const REASONS = [
  { match: /leak/i, reason: "Mask fit", kind: "Clinical" },
  { match: /pressure/i, reason: "Pressure discomfort", kind: "Clinical" },
  { match: /nose|nasal/i, reason: "Nasal blockage", kind: "Clinical" },
  { match: /closed in|claustro/i, reason: "Mask discomfort", kind: "Clinical" },
  { match: /unanswered|no use/i, reason: "Lost contact", kind: "Operational" },
  { match: /cost|price|afford/i, reason: "Cost", kind: "Operational" },
];
export function reasonOf(p) {
  const cause = p.followUp?.cause;
  if (!cause) return null;
  const r = REASONS.find((x) => x.match.test(cause)) || { reason: "Other", kind: "Operational" };
  return { ...r, cause, action: p.followUp.action };
}

/* ---------- Nights with central AHI and P95 pressure ---------- */

export function pressureRange(p) {
  const m = (p.therapy?.pressureRange || "").match(/(\d+)\D+(\d+)/);
  return m ? { min: +m[1], max: +m[2] } : { min: 4, max: 20 };
}

export function nightsOf(p) {
  const r = seed(`${p.id}-nights`);
  const { min, max } = pressureRange(p);
  return (p.nights || []).map((n) => {
    const used = n.hours > 0;
    return {
      ...n,
      cahi: used ? round1(n.ahi * between(r, 0.08, 0.22)) : null,
      p95: used ? round1(Math.min(max, min + (max - min) * between(r, 0.45, 0.8))) : null,
      leak: used ? n.leak : null,
      ahi: used ? n.ahi : null,
    };
  });
}

// Share of nights at or over 4 hours in the 30 nights up to a date.
export function usagePctOn(p, iso) {
  const from = addDays(iso, -(USAGE_GOAL.nights - 1));
  const window = (p.nights || []).filter((n) => n.date >= from && n.date <= iso);
  if (window.length < 7) return null;
  return Math.round((window.filter((n) => n.hours >= USAGE_GOAL.hours).length / window.length) * 100);
}

/* ---------- Sleep study detail ---------- */

const STAGE_LEVEL = { Wake: 4, REM: 3, Light: 2, Deep: 1 };
export const STAGE_NAMES = { 4: "Wake", 3: "REM", 2: "Light", 1: "Deep" };

export function sleepStudyOf(p) {
  const d = p.diagnosis;
  if (!d) return null;
  const r = seed(`${p.id}-study`);
  const tst = d.totalSleepHrs;
  const studyHrs = tst + between(r, 0.5, 1.3);
  const startMin = 22 * 60 + Math.round(between(r, 0, 70));
  const endMin = startMin + Math.round(studyHrs * 60);
  const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const rem = round1(between(r, 14, 22));
  const deep = round1(between(r, 8, 18));
  const light = round1(100 - rem - deep);
  const supinePct = Math.round(between(r, 38, 60));
  const others = [between(r, 1, 3), between(r, 2, 4), between(r, 2, 4)];
  const sum = others.reduce((a, b) => a + b, 0);
  const [prone, right, left] = others.map((x) => Math.round(((100 - supinePct) * x) / sum));
  const tstMin = Math.round(tst * 60);
  const pos = (name, pct, factor) => ({ name, mins: Math.round((tstMin * pct) / 100), pct, ahi: round1(d.ahi * factor) });

  // Hypnogram and heart rate, one point every 5 minutes through the night.
  const start = new Date(`${d.date}T${clock(startMin)}:00`);
  const steps = Math.round((endMin - startMin) / 5);
  const hypnogram = [];
  const heartRate = [];
  const baseHr = between(r, 58, 72);
  for (let i = 0; i <= steps; i++) {
    const t = new Date(start.getTime() + i * 5 * 60000);
    const cycle = (i % 18) / 18; // ~90-minute sleep cycles
    let level;
    if (i < 3 || i > steps - 2) level = 4;
    else if (r() < 0.06 + d.ahi / 600) level = 4; // arousals, more with higher AHI
    else if (cycle < 0.2) level = 2;
    else if (cycle < 0.5) level = i < steps / 2 ? 1 : 2;
    else if (cycle < 0.75) level = 2;
    else level = 3;
    hypnogram.push({ group: "Sleep stage", date: t, value: level });
    const spike = level === 4 ? between(r, 8, 18) : r() < d.ahi / 120 ? between(r, 6, 14) : 0;
    heartRate.push({ group: "Heart rate", date: t, value: Math.round(baseHr + between(r, -3, 3) + spike - (level === 1 ? 4 : 0)) });
  }

  return {
    type: d.studyType === "Home sleep test" ? `Home sleep test (${d.vendor})` : d.studyType,
    vendor: d.vendor,
    date: d.date,
    start: clock(startMin),
    end: clock(endMin),
    studyHrs,
    tst,
    efficiency: Math.round((tst / studyHrs) * 100),
    latencyMin: Math.round(between(r, 8, 32)),
    ahi: d.ahi,
    rdi: round1(d.ahi + between(r, 1.5, 6)),
    odi: d.odi,
    cahi: round1(d.ahi * between(r, 0.04, 0.16)),
    remAhi: round1(d.ahi * between(r, 1.15, 1.7)),
    severity: d.severity,
    spo2Mean: Math.round(between(r, 92, 96)),
    spo2Lowest: d.lowestSpo2,
    t90: round1(Math.max(0.2, (100 - d.lowestSpo2) * between(r, 0.2, 0.6))),
    hypoxicBurden: round1(d.ahi * between(r, 1.2, 2.2)),
    pulseMean: Math.round(baseHr + 4),
    pulseMin: Math.round(baseHr - 8),
    pulseMax: Math.round(baseHr + 26),
    stages: { rem, light, deep },
    positions: [
      pos("Supine", supinePct, 1.45),
      pos("Prone", prone, 0.4),
      pos("Right", right, 0.6),
      pos("Left", left, 0.55),
      pos("Non-supine", 100 - supinePct, 0.55),
    ],
    hypnogram,
    heartRate,
  };
}

