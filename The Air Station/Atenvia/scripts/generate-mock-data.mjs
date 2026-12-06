// Generates mock patients.json for the Atenvia prototype.
import fs from "node:fs";

const out = process.argv[2];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const r1 = (n) => Math.round(n * 10) / 10;

const TODAY = new Date("2026-12-06T00:00:00");
const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() - n); return d; };

const people = [
  ["Tan Wei Ming", "M", 54], ["Siti Nurhaliza binte Ahmad", "F", 47], ["Rajesh Kumar", "M", 61],
  ["Lim Mei Ling", "F", 58], ["Chua Boon Keng", "M", 66], ["Nur Aisyah Rahman", "F", 39],
  ["David Ong", "M", 45], ["Wong Kah Wai", "M", 52], ["Priya Nair", "F", 50],
  ["Goh Swee Lan", "F", 63], ["Muhammad Faiz", "M", 42], ["Teo Jun Hao", "M", 36],
  ["Ang Li Hua", "F", 69], ["Ravi Shankar", "M", 57], ["Koh Siew Ping", "F", 48],
  ["Low Chee Keong", "M", 60], ["Hannah Yeo", "F", 33], ["Ismail bin Osman", "M", 71],
];

const devices = [
  { brand: "ResMed", model: "AirSense 11 AutoSet", cloud: "AirView" },
  { brand: "ResMed", model: "AirSense 10 AutoSet", cloud: "AirView" },
  { brand: "Löwenstein", model: "prisma SMART max", cloud: "prisma CLOUD" },
  { brand: "Löwenstein", model: "prisma 20A", cloud: "prisma CLOUD" },
];
const masks = [
  { type: "Nasal", model: "AirFit N30i" }, { type: "Full face", model: "AirFit F30" },
  { type: "Nasal pillows", model: "AirFit P10" }, { type: "Full face", model: "JOYCEone" },
];
const studies = [
  { type: "Home sleep test", vendor: "Itamar WatchPAT" },
  { type: "Home sleep test", vendor: "Somfit" },
  { type: "In-lab polysomnography", vendor: "Hospital sleep lab" },
];
const doctors = ["Dr. Alicia Tan", "Dr. Marcus Lee", "Dr. Farah Hassan"];
const statuses = [
  "non_compliant", "trial", "compliant", "trial", "non_compliant", "compliant",
  "awaiting_study", "trial", "compliant", "dropped_off", "trial", "compliant",
  "non_compliant", "compliant", "trial", "compliant", "awaiting_study", "compliant",
];
const clinicFor = (i) => (i % 5 === 4 ? "c2" : "c1");

const severity = (ahi) => (ahi >= 30 ? "Severe" : ahi >= 15 ? "Moderate" : "Mild");

const patients = people.map(([name, sex, age], i) => {
  const status = statuses[i];
  const id = String(10231 + i * 7);
  const device = pick(devices);
  const mask = pick(masks);
  const study = pick(studies);
  const baseAhi = r1(12 + rnd() * 38);
  let referredOn = daysAgo(40 + Math.floor(rnd() * 300));
  let studyGap = 7 + Math.floor(rnd() * 10);
  const hasTherapy = status !== "awaiting_study";
  const trialDay = status === "trial" ? 3 + Math.floor(rnd() * 24) : null;
  const nightsCount = status === "trial" ? trialDay : 30;

  // Keep the journey consistent with the data shown:
  // trial patients started trialDay days ago; finished trials started 47+ days ago
  // (so the 30-day review is in the past); awaiting patients were referred recently.
  if (status === "trial") referredOn = daysAgo(trialDay + 6 + studyGap + 3);
  else if (status === "awaiting_study") { referredOn = daysAgo(6 + (i % 5)); studyGap = 0; }
  else if (referredOn > daysAgo(70)) referredOn = daysAgo(70 + i * 3);
  const studyDate = status === "awaiting_study" ? daysAgo(-3) : new Date(referredOn.getTime() + studyGap * 864e5);

  const nights = [];
  if (hasTherapy) {
    for (let n = nightsCount - 1; n >= 0; n--) {
      let hours;
      if (status === "compliant") hours = rnd() < 0.08 ? r1(rnd() * 3) : r1(4.5 + rnd() * 3.2);
      else if (status === "non_compliant") hours = rnd() < 0.5 ? r1(rnd() * 2.5) : r1(3 + rnd() * 3);
      else if (status === "dropped_off") hours = n < 18 ? 0 : r1(2 + rnd() * 4);
      else hours = rnd() < 0.2 ? r1(rnd() * 3.5) : r1(4 + rnd() * 3);
      const used = hours > 0;
      nights.push({
        date: iso(daysAgo(n + 1)),
        hours,
        ahi: used ? r1(1 + rnd() * (status === "non_compliant" ? 9 : 4)) : null,
        leak: used ? r1(4 + rnd() * (mask.type === "Full face" ? 26 : 14)) : null,
      });
    }
  }
  const used = nights.filter((x) => x.hours > 0);
  const over4 = nights.filter((x) => x.hours >= 4).length;
  const avg = (arr, k) => (arr.length ? r1(arr.reduce((s, x) => s + x[k], 0) / arr.length) : null);
  const therapy = hasTherapy
    ? {
        periodDays: nightsCount,
        daysUsed: used.length,
        daysOver4h: over4,
        compliancePct: Math.round((over4 / nightsCount) * 100),
        avgUsageHrs: avg(nights, "hours"),
        avgAhi: avg(used, "ahi"),
        leak95: used.length ? r1(Math.max(...used.map((x) => x.leak)) * 0.9) : null,
        pressure95: r1(9 + rnd() * 6),
        pressureRange: "5–15 cmH2O",
        lastNight: nights[nights.length - 1],
      }
    : null;

  const syncHours = Math.floor(rnd() * 20) + 1;
  const lastSync = hasTherapy && status !== "dropped_off"
    ? new Date(TODAY.getTime() + (8 - syncHours) * 3600 * 1000).toISOString()
    : hasTherapy ? daysAgo(18).toISOString() : null;

  const trialStart = hasTherapy ? new Date(studyDate) : null;
  if (trialStart) trialStart.setDate(trialStart.getDate() + 6);
  if (status === "trial") trialStart.setTime(daysAgo(trialDay).getTime());

  const journey = [
    { stage: "Referred to The Air Station", date: iso(referredOn), done: true },
    { stage: `${study.type} (${study.vendor})`, date: status === "awaiting_study" ? iso(daysAgo(-3)) : iso(studyDate), done: status !== "awaiting_study" },
    { stage: "Mask fitting", date: trialStart ? iso(trialStart) : null, done: hasTherapy },
    { stage: "CPAP trial started", date: trialStart ? iso(trialStart) : null, done: hasTherapy },
    { stage: "Day 3 check-in", date: trialStart ? iso(new Date(trialStart.getTime() + 3 * 864e5)) : null, done: hasTherapy && (status !== "trial" || trialDay >= 3) },
    { stage: "Day 10 check-in", date: trialStart ? iso(new Date(trialStart.getTime() + 10 * 864e5)) : null, done: hasTherapy && (status !== "trial" || trialDay >= 10) },
    { stage: "Day 17 check-in", date: trialStart ? iso(new Date(trialStart.getTime() + 17 * 864e5)) : null, done: hasTherapy && (status !== "trial" || trialDay >= 17) },
    { stage: "Trial review", date: trialStart ? iso(new Date(trialStart.getTime() + 30 * 864e5)) : null, done: ["compliant", "non_compliant", "dropped_off"].includes(status) },
    { stage: status === "dropped_off" ? "Stopped therapy" : "On long-term therapy", date: null, done: ["compliant", "dropped_off"].includes(status) },
  ];

  const notes = [];
  if (hasTherapy) {
    if (status !== "trial" || trialDay >= 10) notes.push({ id: `${id}-n1`, author: "Rachel Koh", org: "The Air Station", role: "Clinical support", date: new Date(trialStart.getTime() + 10 * 864e5 + 3 * 3600e3).toISOString(), body: "Day 10 call done. Patient reports dry mouth in the mornings. Advised to turn humidity up by one step. Will review again on day 17." });
    if (status === "non_compliant") notes.push({ id: `${id}-n2`, author: "Rachel Koh", org: "The Air Station", role: "Clinical support", date: daysAgo(3).toISOString(), body: "High mask leak on most nights and air blowing into the eyes. Booked a refit to try a smaller cushion size. Usage below 4 hours on most nights so far." });
    if (status === "compliant") notes.push({ id: `${id}-n2`, author: doctors[i % 3], org: "Clinic", role: "Doctor", date: daysAgo(5).toISOString(), body: "Seen in clinic. Reports better daytime alertness and BP is down on home readings. Continue current settings." });
    if (status === "dropped_off") notes.push({ id: `${id}-n2`, author: "Rachel Koh", org: "The Air Station", role: "Clinical support", date: daysAgo(15).toISOString(), body: "No usage for over two weeks. Two calls unanswered. Sent a message to reschedule a check-in." });
  }

  // Short follow-up summary written by The Air Station's clinical support team.
  const followUp =
    status === "non_compliant" ? { cause: "High mask leak, air blowing into the eyes", action: "Refit booked to try a smaller cushion size", updatedAt: daysAgo(3).toISOString(), by: "Rachel Koh" }
    : status === "dropped_off" ? { cause: "No use for over 2 weeks, calls unanswered", action: "Message sent to reschedule a check-in", updatedAt: daysAgo(15).toISOString(), by: "Rachel Koh" }
    : null;

  const reports = [];
  if (status !== "awaiting_study") reports.push({ id: `${id}-r1`, kind: "Sleep study", title: `${study.type} report`, source: study.vendor, date: iso(studyDate), format: "PDF" });
  if (hasTherapy && status !== "trial") reports.push({ id: `${id}-r2`, kind: "CPAP", title: "30-day compliance report", source: device.cloud, date: iso(daysAgo(1)), format: "PDF" });
  if (hasTherapy && status === "compliant") reports.push({ id: `${id}-r3`, kind: "CPAP", title: "30-day compliance report", source: device.cloud, date: iso(daysAgo(31)), format: "PDF" });

  return {
    id,
    name,
    sex,
    age,
    dob: `${2026 - age}-0${(i % 9) + 1}-1${i % 9}`,
    phone: `+65 9${String(1000000 + Math.floor(rnd() * 8999999)).slice(0, 3)} ${String(1000 + Math.floor(rnd() * 8999))}`,
    email: `${name.split(" ")[0].toLowerCase()}.${id}@example.com`,
    clinicId: clinicFor(i),
    referringDoctor: doctors[i % 3],
    referredOn: iso(referredOn),
    status,
    trialDay,
    device: hasTherapy ? { ...device, serial: `${device.brand === "ResMed" ? "2321" : "LW"}${id}${i}` } : null,
    mask: hasTherapy ? { ...mask, size: pick(["S", "M", "L"]) } : null,
    diagnosis: status === "awaiting_study" ? null : {
      studyType: study.type, vendor: study.vendor, date: iso(studyDate),
      ahi: baseAhi, odi: r1(baseAhi * (0.7 + rnd() * 0.3)), lowestSpo2: Math.round(92 - baseAhi * 0.4 - rnd() * 6),
      totalSleepHrs: r1(5 + rnd() * 2.5), severity: severity(baseAhi),
    },
    therapy,
    nights,
    lastSync,
    journey,
    followUp,
    notes,
    reports,
  };
});

fs.writeFileSync(out, JSON.stringify(patients, null, 2));
console.log("wrote", patients.length);
