// Patient details the mock data doesn't carry yet: address, body measurements, medical history and
// caregiver. Made up from each patient's id, so they stay the same on every load. Used by V1 and V2.
// With real data, replace the function body and keep the shape.

import { between, pick, round1, seed } from "@/lib/clinical";

const STREETS = ["Orchard Road", "Bukit Timah Road", "Tampines Street 21", "Ang Mo Kio Avenue 3", "Jurong West Street 52", "Toa Payoh Lorong 1", "Bedok North Avenue 2", "Clementi Avenue 4"];
const HISTORY = [
  "Hypertension, loud snoring reported by spouse",
  "Type 2 diabetes, hypertension",
  "High cholesterol, daytime sleepiness",
  "Atrial fibrillation, morning headaches",
  "Obesity, gastric reflux",
  "No significant history, witnessed pauses in breathing",
];

// Caregiver names fit the patient's family name and the relationship.
const SURNAMES = /\b(Ang|Chen|Chia|Chong|Chua|Foo|Goh|Ho|Koh|Lau|Lee|Leong|Lim|Low|Ng|Ong|Soh|Tan|Tay|Teo|Tham|Toh|Wong|Yap|Yeo)\b/;
const GIVEN = {
  chinese: { F: ["Mei Hua", "Li Ting"], M: ["Wei Jie", "Jun Kai"] },
  malay: { F: ["Aishah", "Nurul"], M: ["Farid", "Hakim"] },
  indian: { F: ["Kavitha", "Anjali"], M: ["Suresh", "Arjun"] },
};

function caregiverOf(p, group) {
  const r = seed(`${p.id}-caregiver`);
  if (r() < 0.25) return null;
  const relation = pick(r, ["Spouse", "Daughter", "Son"]);
  const sex = relation === "Daughter" || (relation === "Spouse" && p.sex === "M") ? "F" : "M";
  const given = pick(r, GIVEN[group][sex].filter((n) => !p.name.includes(n)));
  const surname = group === "chinese" ? p.name.match(SURNAMES)?.[0] : null;
  const digits = String(Math.floor(between(r, 1000000, 9999999)));
  return { name: surname ? `${surname} ${given}` : given, relation, phone: `+65 9${digits.slice(0, 3)} ${digits.slice(3)}` };
}

export function profileOf(p) {
  const r = seed(`${p.id}-profile`);
  const height = Math.round(between(r, p.sex === "M" ? 162 : 150, p.sex === "M" ? 182 : 168));
  const bmi = round1(between(r, 23, 34));
  const weight = Math.round((bmi * height * height) / 10000);
  const malay = /binte|bin |Muhammad|Nur |Siti|Hafiz|Nadia|Rosnah|Sharifah|Zainal/.test(p.name);
  const indian = /Kumar|Nair|Shankar|Rajesh|Priya|Ravi|Rajan|Subramaniam|Pillai|Krishnan|Singh|Lakshmi|Menon/.test(p.name);
  const unit = `#${String(Math.floor(between(r, 2, 20))).padStart(2, "0")}-${String(Math.floor(between(r, 10, 120))).padStart(2, "0")}`;
  const block = Math.floor(between(r, 1, 600));
  const address = `${block} ${pick(r, STREETS)}, ${unit}, Singapore ${Math.floor(between(r, 100000, 829999))}`;
  const caregiver = caregiverOf(p, malay ? "malay" : indian ? "indian" : "chinese");
  return {
    address,
    citizenship: r() > 0.2 ? "Singapore citizen" : "Permanent resident",
    language: malay ? "Malay" : indian ? (r() > 0.5 ? "English" : "Tamil") : r() > 0.4 ? "English" : "Mandarin",
    height,
    weight,
    bmi,
    history: pick(r, HISTORY),
    caregiver: caregiver && { ...caregiver, address },
  };
}
