// Generates mock patients for the Atenvia prototype.
//   node scripts/generate-mock-data.mjs data/patients.json           15 patients (V1)
//   node scripts/generate-mock-data.mjs data/patients-v2.json 100     100 patients (V2)
// The first 15 are the same in both files; the rest follow a realistic spread of stages,
// clinics and doctors.
import fs from "node:fs";

const out = process.argv[2];
const COUNT = Number(process.argv[3] || 15);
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
  ["Lee Kok Wah", "M", 58], ["Fatimah binte Yusof", "F", 55], ["Arun Pillai", "M", 49],
  ["Ng Hui Min", "F", 44], ["Benjamin Tay", "M", 38], ["Zainal Abidin", "M", 64],
  ["Chen Xiu Ying", "F", 61], ["Kumaravel Suppiah", "M", 53], ["Jessica Lau", "F", 41],
  ["Tham Kok Leong", "M", 67], ["Nadia Iskandar", "F", 37], ["Ho Jia Wei", "M", 46],
  ["Sharifah Aminah", "F", 59], ["Vincent Soh", "M", 51], ["Lakshmi Devi", "F", 62],
  ["Toh Wee Kiat", "M", 55], ["Amanda Chia", "F", 43], ["Hafiz Kamal", "M", 48],
  ["Yap Siew Lin", "F", 57], ["Gurdeep Singh", "M", 65], ["Ong Pei Shan", "F", 40],
  ["Kelvin Foo", "M", 59], ["Rosnah Ismail", "F", 66], ["Eric Tan Choon Hock", "M", 70],
  ["Mei Fong Leong", "F", 52], ["Sanjay Menon", "M", 44], ["Chong Wai Kit", "M", 50],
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
// 15 patients for the demo: 11 at Novena (c1), 4 at Orchard (c2), every status represented.
const roster = [
  ["non_compliant", "c1"], ["trial", "c1"], ["compliant", "c1"], ["trial", "c1"],
  ["non_compliant", "c2"], ["compliant", "c1"], ["awaiting_study", "c1"], ["compliant", "c2"],
  ["compliant", "c1"], ["dropped_off", "c1"], ["trial", "c2"], ["compliant", "c1"],
  ["non_compliant", "c1"], ["awaiting_study", "c1"], ["compliant", "c2"],
];
// Beyond the first 15: roughly what a clinic panel looks like. Most patients on long-term CPAP,
// about a quarter of them below goal, a steady flow of new referrals and trials.
{
  let s2 = 99;
  const r2 = () => ((s2 = (s2 * 48271) % 2147483647) / 2147483647);
  const mix = [["compliant", 44], ["non_compliant", 16], ["trial", 18], ["awaiting_study", 13], ["dropped_off", 9]];
  const total = mix.reduce((a, [, n]) => a + n, 0);
  while (roster.length < COUNT) {
    let x = r2() * total;
    const status = mix.find(([, n]) => (x -= n) < 0)[0];
    roster.push([status, r2() < 0.6 ? "c1" : "c2"]);
  }
  // More names: first names and surnames that fit Singapore, never repeating a full name.
  const firsts = {
    M: ["Wei Jie", "Jun Kai", "Kok Leong", "Boon Huat", "Ahmad", "Hafiz", "Rizwan", "Suresh", "Vijay", "Daniel", "Marcus", "Jonathan", "Kenneth", "Farid", "Arjun", "Hong Wei", "Zhi Hao", "Syed"],
    F: ["Mei Ling", "Hui Min", "Li Ting", "Siew Ling", "Aminah", "Nurul", "Farah", "Kavitha", "Meena", "Rachel", "Grace", "Michelle", "Pei Ling", "Shu Fen", "Anita", "Zarina", "Yan Ting", "Deepa"],
  };
  const lasts = { chinese: ["Tan", "Lim", "Lee", "Ng", "Wong", "Goh", "Chua", "Ong", "Koh", "Teo", "Ho", "Chan", "Yeo", "Sim", "Low", "Toh"], malay: ["bin Rahman", "binte Ismail", "bin Hassan", "binte Salleh", "bin Yusof", "binte Ahmad"], indian: ["Pillai", "Nair", "Rajan", "Krishnan", "Subramaniam", "Menon"] };
  const taken = new Set(people.map((x) => x[0]));
  while (people.length < COUNT) {
    const sex = r2() < 0.62 ? "M" : "F"; // sleep apnoea is diagnosed more often in men
    const first = firsts[sex][Math.floor(r2() * firsts[sex].length)];
    const malay = /Ahmad|Hafiz|Rizwan|Farid|Syed|Aminah|Nurul|Farah|Zarina/.test(first);
    const indian = /Suresh|Vijay|Arjun|Kavitha|Meena|Anita|Deepa/.test(first);
    let name;
    if (malay) { const l = lasts.malay.filter((x) => x.startsWith(sex === "M" ? "bin " : "binte "))[Math.floor(r2() * 3)]; name = `${first} ${l}`; }
    else if (indian) name = `${first} ${lasts.indian[Math.floor(r2() * lasts.indian.length)]}`;
    else if (/Daniel|Marcus|Jonathan|Kenneth|Rachel|Grace|Michelle/.test(first)) name = `${first} ${lasts.chinese[Math.floor(r2() * lasts.chinese.length)]}`;
    else name = `${lasts.chinese[Math.floor(r2() * lasts.chinese.length)]} ${first}`;
    if (taken.has(name)) continue;
    taken.add(name);
    people.push([name, sex, 32 + Math.floor(r2() * 42)]);
  }
}
const statuses = roster.map((r) => r[0]);

// Why a patient is below goal, and what The Air Station's clinical support team is doing.
const issues = [
  { cause: "High mask leak, air blowing into the eyes", action: "Refit booked to try a smaller cushion size" },
  { cause: "Dry mouth and nose in the mornings", action: "Humidity raised one step, reviewing next week" },
  { cause: "Feels closed in with the full face mask", action: "Switching to nasal pillows on Thursday" },
  { cause: "Pressure feels too strong when falling asleep", action: "Ramp time set to 30 minutes" },
  { cause: "Blocked nose most nights", action: "Asked patient to see GP for nasal spray" },
  { cause: "Travelling for work, machine left at home", action: "Travel CPAP loan offered for next trip" },
];
const clinicFor = (i) => roster[i][1];

const severity = (ahi) => (ahi >= 30 ? "Severe" : ahi >= 15 ? "Moderate" : "Mild");

const patients = people.slice(0, roster.length).map(([name, sex, age], i) => {
  const status = statuses[i];
  const issue = issues[(i + Math.floor(i / 6)) % issues.length];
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
  else if (status === "awaiting_study") { referredOn = daysAgo(3 + ((i * 5) % 19)); studyGap = 0; }
  else if (referredOn > daysAgo(70)) referredOn = daysAgo(70 + (i % 40) * 7);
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

  // Nights before the last 30, back to the start of the trial, so the patient page can show the
  // trial period and any date range. Uses its own seeded generator so every other value stays the same.
  if (hasTherapy && status !== "trial") {
    let seed = Number(id);
    const r = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const first = nights[0].date;
    const history = [];
    for (const d = new Date(trialStart); iso(d) < first; d.setDate(d.getDate() + 1)) {
      const sinceStart = Math.round((d - trialStart) / 864e5);
      const good = status === "compliant" || sinceStart < 45; // others were fine early on, then slipped
      const hours = good ? (r() < 0.12 ? r1(r() * 3.5) : r1(4.2 + r() * 3)) : (r() < 0.45 ? r1(r() * 3) : r1(3 + r() * 3));
      const on = hours > 0;
      history.push({ date: iso(d), hours, ahi: on ? r1(1 + r() * 4) : null, leak: on ? r1(4 + r() * (mask.type === "Full face" ? 26 : 14)) : null });
    }
    nights.unshift(...history);
  }

  // Mask cushions are swapped every 6 months and machines serviced yearly, counted from the fitting.
  // A few are left overdue so the list shows what that looks like.
  const nextEvery = (from, days) => { const d = new Date(from); while (d <= TODAY) d.setDate(d.getDate() + days); return d; };
  const maskChangeDue = !trialStart ? null : i % 5 === 0 && status !== "trial" ? iso(daysAgo(9 + i)) : iso(nextEvery(trialStart, 182));
  const serviceDue = !trialStart ? null : i === 8 ? iso(daysAgo(20)) : iso(nextEvery(trialStart, 365));

  const journey = [
    { stage: "Referred to The Air Station", date: iso(referredOn), done: true },
    { stage: `${study.type} (${study.vendor})`, date: status === "awaiting_study" ? null : iso(studyDate), done: status !== "awaiting_study" },
    { stage: "Mask fitting", date: trialStart ? iso(trialStart) : null, done: hasTherapy },
    { stage: "CPAP trial started", date: trialStart ? iso(trialStart) : null, done: hasTherapy },
    { stage: "Day 3 check-in", date: trialStart ? iso(new Date(trialStart.getTime() + 3 * 864e5)) : null, done: hasTherapy && (status !== "trial" || trialDay >= 3) },
    { stage: "Day 10 check-in", date: trialStart ? iso(new Date(trialStart.getTime() + 10 * 864e5)) : null, done: hasTherapy && (status !== "trial" || trialDay >= 10) },
    { stage: "Day 17 check-in", date: trialStart ? iso(new Date(trialStart.getTime() + 17 * 864e5)) : null, done: hasTherapy && (status !== "trial" || trialDay >= 17) },
    { stage: "Trial review", date: trialStart ? iso(new Date(trialStart.getTime() + 30 * 864e5)) : null, done: ["compliant", "non_compliant", "dropped_off"].includes(status) },
    { stage: status === "dropped_off" ? "Stopped therapy" : "On long-term therapy", date: null, done: ["compliant", "dropped_off"].includes(status) },
  ];

  const notes = []; // filled in by buildNotes() below, once the rest of the record exists

  // Short follow-up summary written by The Air Station's clinical support team.
  const trialBehind = status === "trial" && therapy && therapy.compliancePct < 70 && trialDay >= 5;
  const followUp =
    status === "non_compliant" || trialBehind ? { ...issue, updatedAt: daysAgo(1 + (i % 5)).toISOString(), by: i % 2 ? "Rachel Koh" : "Daniel Sim" }
    : status === "dropped_off" ? { cause: "No use for over 2 weeks, calls unanswered", action: "Message sent to reschedule a check-in", updatedAt: daysAgo(15).toISOString(), by: "Rachel Koh" }
    : null;

  // Sleep study booking, for patients still waiting for one.
  const waitDays = Math.round((TODAY - referredOn) / 864e5);
  const studyBooking = status !== "awaiting_study" ? null
    : waitDays > 14 ? { booked: false, note: "Patient hasn't replied to 3 calls", type: study.type }
    : i % 3 === 0 ? { booked: false, note: "Calling patient to book", type: study.type }
    : { booked: true, date: iso(daysAgo(-(2 + (i % 6)))), type: study.type, vendor: study.vendor };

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
    studyBooking,
    maskChangeDue,
    serviceDue,
    notes,
    reports,
  };
});

// V2 only (patients after the first 15, so V1's file never changes). No randomness, so every
// other value stays as it was. From the 22 Dec 2026 review:
//   - "Waiting to start CPAP": sleep test done, moderate or severe sleep apnoea, CPAP trial not
//     started yet, so a doctor can see who to start first (Dia).
//   - After the trial review: bought the machine (the date counts as CPAP adoption), or returned
//     the trial unit and went another way, e.g. an oral appliance (Andrew).
//   - Each machine says whether it's a trial unit or the patient's own; a bought machine keeps
//     the trial unit's serial number as history.
if (COUNT > 15) {
  const later = (i) => i >= 15;
  const plusDays = (isoDate, n) => iso(new Date(new Date(`${isoDate}T00:00:00`).getTime() + n * 864e5));
  // Five of the longer waits for a sleep test become "sleep test done, waiting to start CPAP".
  const toStart = patients
    .map((p, i) => [p, i])
    .filter(([p, i]) => later(i) && p.status === "awaiting_study" && (TODAY - new Date(p.referredOn)) / 864e5 >= 10)
    .slice(0, 5);
  toStart.forEach(([p, i], k) => {
    const studyType = p.studyBooking.type;
    const vendor = p.studyBooking.vendor || (studyType === "Home sleep test" ? "Somfit" : "Hospital sleep lab");
    const ahi = [52.4, 18.6, 34.1, 41.7, 27.3][k];
    const studyDate = plusDays(p.referredOn, 4);
    p.status = "awaiting_trial";
    p.studyBooking = null;
    p.diagnosis = {
      studyType, vendor, date: studyDate,
      ahi, odi: r1(ahi * 0.82), lowestSpo2: Math.round(90 - ahi * 0.35),
      totalSleepHrs: r1(5.4 + (k % 3) * 0.6), severity: severity(ahi),
    };
    // Booked: mask fitting and trial start on the same day, a few days from now.
    const booked = k === 1 || k === 4;
    const fitting = booked ? iso(daysAgo(-(2 + k))) : null;
    p.trialBooking = booked ? { booked: true, date: fitting } : { booked: false, note: "Calling patient to book the mask fitting" };
    p.journey[1] = { stage: `${studyType} (${vendor})`, date: studyDate, done: true };
    p.journey[2] = { ...p.journey[2], date: fitting };
    p.journey[3] = { ...p.journey[3], date: fitting };
    p.reports = [{ id: `${p.id}-r1`, kind: "Sleep study", title: `${studyType} report`, source: vendor, date: studyDate, format: "PDF" }];
  });

  // Three trials that ended without buying: the trial unit went back.
  const returned = patients
    .map((p, i) => [p, i])
    .filter(([p, i]) => later(i) && p.status === "trial" && p.trialDay >= 20)
    .slice(0, 3);
  // The second one hasn't decided yet: "Pending decision" (Pam, 22 Dec dashboard review).
  const nextSteps = ["Oral appliance (MAD)", "Deciding whether to buy a machine", "Oral appliance (MAD)"];
  returned.forEach(([p], k) => {
    const start = p.journey[3].date;
    const review = plusDays(start, 30);
    // Move the trial back in time so the review has happened: same nights, earlier dates.
    const shift = Math.round((new Date(`${review}T00:00:00`) - TODAY) / 864e5) + 3 + k * 6;
    const back = (d) => (d ? plusDays(d, -shift) : d);
    p.referredOn = back(p.referredOn);
    p.journey = p.journey.map((s, n) => ({ ...s, date: back(s.date), done: n <= 7 }));
    p.journey[8] = { stage: "Returned trial unit", date: p.journey[7].date, done: true };
    p.diagnosis = { ...p.diagnosis, date: back(p.diagnosis.date) };
    p.reports = p.reports.map((r) => ({ ...r, date: back(r.date) }));
    p.nights = p.nights.map((n) => ({ ...n, date: back(n.date) }));
    p.lastSync = p.nights.length ? `${p.nights[p.nights.length - 1].date}T06:00:00.000Z` : null;
    p.status = "trial_ended";
    p.trialDay = null;
    p.followUp = null;
    p.maskChangeDue = null;
    p.serviceDue = null;
    p.afterTrial = { outcome: "returned", date: p.journey[7].date, next: nextSteps[k] };
    p.returnedUnit = { ...p.device, ownership: "Trial unit", returnedOn: p.journey[7].date };
    p.device = null;
  });

  // Screening and sleep study patients for both clinics (22 Dec dashboard review): some long-term
  // patients are restarted as recent referrals. Same names and doctors, everything else reset.
  const restart = (p, i, k, { tested = false, booked = false, ahi = null } = {}) => {
    const studyType = p.diagnosis.studyType;
    const vendor = p.diagnosis.vendor;
    p.referredOn = iso(daysAgo(tested ? 9 + k : 3 + ((k * 4) % 11)));
    Object.assign(p, { trialDay: null, device: null, mask: null, therapy: null, nights: [], lastSync: null, followUp: null, maskChangeDue: null, serviceDue: null, reports: [] });
    delete p.afterTrial;
    p.journey = p.journey.map((s, n) => ({ ...s, date: n === 0 ? p.referredOn : null, done: n === 0 }));
    p.journey[1] = { stage: `${studyType} (${vendor})`, date: null, done: false };
    p.journey[8] = { stage: "On long-term therapy", date: null, done: false };
    if (!tested) {
      p.status = "awaiting_study";
      p.diagnosis = null;
      p.studyBooking = booked
        ? { booked: true, date: iso(daysAgo(-(2 + (i % 6)))), type: studyType, vendor }
        : { booked: false, note: "Calling patient to book", type: studyType };
      return;
    }
    // Sleep test done 3 days ago, results not gone through with the patient yet.
    const date = iso(daysAgo(3));
    const a = ahi ?? p.diagnosis.ahi;
    p.status = "awaiting_trial";
    p.studyBooking = null;
    p.diagnosis = { ...p.diagnosis, date, ahi: a, odi: r1(a * 0.82), lowestSpo2: Math.round(92 - a * 0.35), severity: a < 5 ? "Normal" : severity(a) };
    p.trialBooking = { booked: false, note: "Results to go through with the patient" };
    p.journey[1] = { ...p.journey[1], date, done: true };
    p.reports = [{ id: `${p.id}-r1`, kind: "Sleep study", title: `${studyType} report`, source: vendor, date, format: "PDF" }];
    p.resultsPending = true;
  };
  const pool = (clinic) => patients.map((p, i) => [p, i]).filter(([p, i]) => later(i) && p.status === "compliant" && p.clinicId === clinic);
  const c1 = pool("c1");
  const c2 = pool("c2");
  [c1[0], c1[1], c2[0], c2[1], c2[2]].forEach(([p, i], k) => restart(p, i, k));
  [c2[3], c2[4], c2[5]].forEach(([p, i], k) => restart(p, i, k, { booked: true }));
  [c1[2], c1[3], c2[6], c2[7]].forEach(([p, i], k) => restart(p, i, k, { tested: true, ahi: [36.2, 3.4, 22.5, 4.1][k] }));

  // Every stage, status, severity and trial day at both clinics, a few patients each (22 Dec
  // review). Gaps are filled with copies of a patient already at that point, under a new name.
  const EXTRA = [
    ["Ng Siew Hoon", "F", 58], ["Teo Boon Kiat", "M", 61], ["Rahimah binte Osman", "F", 54], ["Gopal Ramasamy", "M", 66],
    ["Chong Wai Mun", "M", 49], ["Lim Bee Choo", "F", 63], ["Iskandar bin Latif", "M", 52], ["Priya Raman", "F", 45],
    ["Koh Teck Seng", "M", 57], ["Wee Ai Ling", "F", 50], ["Benjamin Foo", "M", 44], ["Sharifah binte Alwi", "F", 60],
    ["Loh Chin Hock", "M", 68], ["Janet Quek", "F", 53], ["Ravindran Muthu", "M", 59], ["Seah Poh Lin", "F", 47],
    ["Tay Kian Huat", "M", 62], ["Norhayati binte Samad", "F", 56], ["Edwin Kwek", "M", 41], ["Leong Mei Yee", "F", 64],
    ["Harish Kumar", "M", 55], ["Heng Swee Lan", "F", 58], ["Mohamed Firdaus", "M", 48], ["Pang Lai Kuen", "F", 66],
    ["Victor Chia", "M", 51], ["Chew Geok Hong", "F", 61], ["Ang Teck Soon", "M", 70], ["Lydia Soh", "F", 43],
  ];
  let extra = 0;
  const copyOf = (src, clinicId) => {
    const [name, sex, age] = EXTRA[extra];
    const id = String(11003 + extra * 7);
    const p = JSON.parse(JSON.stringify(src).replaceAll(src.id, id));
    Object.assign(p, { id, name, sex, age, clinicId, email: `${name.split(" ")[0].toLowerCase()}.${id}@example.com`, referringDoctor: doctors[extra % 3] });
    extra += 1;
    patients.push(p);
    return p;
  };
  // At least n patients at the clinic passing test, copying one from either clinic if short.
  const atLeast = (clinic, test, n) => {
    const have = patients.filter((p) => p.clinicId === clinic && test(p));
    const src = have[0] ?? patients.find(test);
    while (have.length < n) have.push(copyOf(src, clinic));
    return have;
  };
  const setAhi = (p, a) => {
    p.diagnosis = { ...p.diagnosis, ahi: a, odi: r1(a * 0.82), lowestSpo2: Math.round(92 - a * 0.35), severity: a < 5 ? "Normal" : severity(a) };
  };
  // A trial on day d: the last d nights, dates and check-ins to match.
  const setTrialDay = (p, d) => {
    const nights = [];
    for (let n = d; n >= 1; n--) nights.push({ ...p.nights[(d - n) % p.nights.length], date: iso(daysAgo(n)) });
    const used = nights.filter((x) => x.hours > 0);
    const over4 = nights.filter((x) => x.hours >= 4).length;
    const avg = (arr, k) => (arr.length ? r1(arr.reduce((t, x) => t + x[k], 0) / arr.length) : null);
    p.nights = nights;
    p.trialDay = d;
    p.therapy = {
      ...p.therapy, periodDays: d, daysUsed: used.length, daysOver4h: over4, compliancePct: Math.round((over4 / d) * 100),
      avgUsageHrs: avg(nights, "hours"), avgAhi: avg(used, "ahi"), leak95: used.length ? r1(Math.max(...used.map((x) => x.leak)) * 0.9) : null,
      lastNight: nights[nights.length - 1],
    };
    if (d < 5) p.followUp = null;
    const start = iso(daysAgo(d));
    const tested = plusDays(start, -6);
    p.referredOn = plusDays(tested, -10);
    p.diagnosis = { ...p.diagnosis, date: tested };
    p.reports = p.reports.map((r) => (r.kind === "Sleep study" ? { ...r, date: tested } : r));
    const offsets = [-16, -6, 0, 0, 3, 10, 17, 30];
    p.journey = p.journey.map((s, n) => (n > 7 ? s : { ...s, date: plusDays(start, offsets[n]), done: n < 4 || (n < 7 && d >= offsets[n]) }));
  };
  const booked = (p) => p.trialBooking?.booked;
  for (const clinic of ["c1", "c2"]) {
    // Screening: both stages with each status.
    atLeast(clinic, (p) => p.status === "awaiting_study" && !p.studyBooking.booked, 6).forEach((p, k) => {
      const stage = k % 2 ? "Consult" : "Questionnaire";
      const status = ["Pending", "Response", "Completed"][Math.floor(k / 2) % 3];
      const consultOn = status === "Completed" ? plusDays(p.referredOn, 2) : iso(daysAgo(-(2 + k)));
      p.screening = { stage, status, consultOn };
    });
    // Sleep study: booked, and completed with each severity.
    atLeast(clinic, (p) => p.status === "awaiting_study" && p.studyBooking.booked, 4);
    atLeast(clinic, (p) => p.resultsPending, 4).forEach((p, k) => setAhi(p, [3.4, 11.6, 22.5, 41.2][k % 4]));
    // Therapy: every stage.
    atLeast(clinic, (p) => p.status === "awaiting_trial" && !p.resultsPending && !booked(p), 2);
    atLeast(clinic, (p) => p.status === "awaiting_trial" && !p.resultsPending && booked(p), 2);
    atLeast(clinic, (p) => p.status === "trial_ended" && p.afterTrial.next.startsWith("Deciding"), 2);
    atLeast(clinic, (p) => p.status === "trial_ended" && !p.afterTrial.next.startsWith("Deciding"), 2);
    // Active trials on each follow-up: D+1, D+3, D+17 and D+24.
    const trials = patients.filter((p) => p.clinicId === clinic && p.status === "trial");
    [[1, 2, 2], [3, 16, 9], [17, 23, 19], [24, 30, 26]].forEach(([from, to, day]) => {
      if (!trials.some((p) => p.trialDay >= from && p.trialDay <= to)) setTrialDay(copyOf(trials[0], clinic), day);
    });
  }

  // Everyone past the trial review bought their machine on the review day; the trial unit's
  // serial number stays as history. Patients on a trial have a trial unit.
  patients.forEach((p, i) => {
    if (!p.device) return;
    if (p.status === "trial") p.device = { ...p.device, ownership: "Trial unit" };
    else if (["compliant", "non_compliant", "dropped_off"].includes(p.status)) {
      p.afterTrial = { outcome: "bought", date: p.journey[7].date };
      p.device = { ...p.device, ownership: "Own machine", boughtOn: p.journey[7].date, trialSerial: `${p.device.brand === "ResMed" ? "2320" : "LT"}${p.id}${i % 10}` };
    }
  });

  // The patient's stage, as the CRM names it (22 Dec dashboard review). Screening → sleep study →
  // therapy; see lib/pathway.js for the groups.
  patients.forEach((p) => {
    p.stage =
      p.screening ? p.screening.stage
      : p.status === "awaiting_study" ? "Sleep test booked"
      : p.resultsPending ? "Sleep test completed"
      : p.status === "awaiting_trial" ? (p.trialBooking.booked ? "Trial booked" : "Pre-therapy consultation")
      : p.status === "trial" ? "Active therapy trial"
      : p.status === "trial_ended" ? (p.afterTrial.next.startsWith("Deciding") ? "Pending decision" : "Therapy discontinuation")
      : p.status === "dropped_off" ? "Therapy discontinuation"
      : "Therapy adoption";
    delete p.resultsPending;
  });
}

// Notes from earlier visits and calls, in step with each patient's journey. No randomness,
// so adding them leaves every other value unchanged.
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const short = (isoDate) => { const d = new Date(`${isoDate}T00:00:00`); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const plus = (isoDate, n) => iso(new Date(new Date(`${isoDate}T00:00:00`).getTime() + n * 864e5));
function buildNotes(p, i) {
  const notes = [];
  const tas = i % 2 ? "Rachel Koh" : "Daniel Sim";
  const add = (date, hour, who, body, attachment = null) => {
    const at = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00+08:00`);
    if (at > TODAY) return;
    const doctor = who === "doctor";
    const specialist = who === "specialist";
    notes.push({
      id: `${p.id}-n${notes.length + 1}`,
      author: doctor ? p.referringDoctor : specialist ? "Dr. Kevin Ng" : tas,
      org: doctor ? "Clinic" : specialist ? "Sleep specialist" : "The Air Station",
      role: doctor ? "Doctor" : specialist ? "Sleep specialist" : "Clinical support",
      date: at.toISOString(),
      body,
      ...(attachment ? { attachment } : {}),
    });
  };
  const j = p.journey;
  const d = p.diagnosis;
  const b = p.studyBooking;

  add(p.referredOn, 10, "doctor", `Referred for suspected sleep apnoea. Loud snoring and daytime sleepiness, Epworth score ${10 + (i % 8)}. BP ${140 + (i % 4) * 4}/${88 + (i % 3) * 3} in clinic.`);
  if (d) add(plus(p.referredOn, 2), 15, "tas", `Called the patient. ${d.studyType} booked for ${short(d.date)}.`);
  else if (b?.booked) add(plus(p.referredOn, 2), 15, "tas", `Called the patient. ${b.type} booked for ${short(b.date)}.`);
  else {
    add(plus(p.referredOn, 2), 15, "tas", "Called twice, no answer. Will try again on Monday.");
    add(plus(p.referredOn, 9), 11, "tas", "Third call unanswered. Sent an SMS with a link to book the sleep test.");
  }
  if (d) {
    add(plus(d.date, 2), 10, "specialist", `Scored the ${d.studyType.toLowerCase()}. AHI ${d.ahi}, ODI ${d.odi}, lowest oxygen ${d.lowestSpo2}%. ${d.severity} obstructive sleep apnoea. Recommend a CPAP trial on auto pressure, 5–15 cmH2O.`);
    add(plus(d.date, 3), 12, "tas", `Sleep test done: ${d.severity.toLowerCase()} obstructive sleep apnoea, AHI ${d.ahi}. Report attached.`, `${d.studyType} report.pdf`);
    add(plus(d.date, 5), 17, "doctor", "Went through the sleep test with the patient. Agreed to start a 30-day CPAP trial.");
  }
  const start = j[3].date;
  if (start && p.mask) {
    add(start, 11, "tas", `Mask fitted: ${p.mask.model}, ${p.mask.type.toLowerCase()}, size ${p.mask.size}. Showed how to use the ramp and clean the mask. Trial started.`);
    add(plus(start, 3), 16, "tas", "Day 3 call. Using it most nights, still getting used to the pressure.");
    add(plus(start, 10), 11, "tas", "Day 10 call. Reports dry mouth in the mornings. Advised to turn humidity up by one step. Will review again on day 17.");
  }
  if (j[7].done) {
    const review = {
      compliant: "Trial review. Meeting the goal and feels more rested. Patient has decided to buy the machine.",
      non_compliant: "Trial review. Use is borderline. Continue with support from The Air Station and review again in a month.",
      dropped_off: "Trial review. Patient unsure about continuing. Agreed to try one more month before deciding.",
      trial_ended: p.afterTrial?.next?.startsWith("Oral")
        ? "Trial review. Patient doesn't want to continue with CPAP. Referred to a dentist for an oral appliance (MAD)."
        : "Trial review. Patient wants time to think before buying a machine. Trial unit to be returned meanwhile.",
    }[p.status];
    add(plus(start, 31), 17, "doctor", review);
  }
  if (p.status === "trial_ended") add(plus(start, 32), 11, "tas", `Trial unit collected (serial ${p.returnedUnit.serial}).`);
  if (p.status === "awaiting_trial") {
    if (p.trialBooking.booked) add(plus(d.date, 6), 11, "tas", `Mask fitting and CPAP trial start booked for ${short(p.trialBooking.date)}.`);
    else add(plus(d.date, 6), 11, "tas", "Called to book the mask fitting, no answer. Will try again tomorrow.");
  }
  if (p.status === "compliant") {
    add(plus(start, 90), 14, "tas", "3-month check. Using it every night, no complaints about the mask.");
    add(iso(daysAgo(5)), 17, "doctor", "Seen in clinic. Better daytime alertness and BP is down on home readings. Continue current settings.");
  }
  if (p.followUp) add(p.followUp.updatedAt.slice(0, 10), 14, "tas", `${p.followUp.cause}. ${p.followUp.action}.`);
  return notes.sort((x, y) => x.date.localeCompare(y.date));
}
patients.forEach((p, i) => { p.notes = buildNotes(p, i); });

fs.writeFileSync(out, JSON.stringify(patients, null, 2));
console.log("wrote", patients.length);
