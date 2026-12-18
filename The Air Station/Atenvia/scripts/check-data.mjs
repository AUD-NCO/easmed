// Checks the mock data, and the numbers made up from it, against lib/schemas.js.
//   npm run check:data      (Node 22.15 or later)
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

// The app's "@/lib/x" imports, resolved without Next.
const root = new URL("../", import.meta.url);
registerHooks({
  resolve: (name, context, next) => next(name.startsWith("@/") ? new URL(`${name.slice(2)}.js`, root).href : name, context),
});

const { z } = await import("zod");
const S = await import("../lib/schemas.js");
const { nightsOf, sleepStudyOf } = await import("../lib/clinical.js");
const { filesOf, profileOf } = await import("../lib/v1.js");
const read = (file) => JSON.parse(readFileSync(new URL(`data/${file}`, root), "utf8"));

let failed = false;
function check(label, schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) failed = true;
  console.log(`${result.success ? "PASS" : "FAIL"}  ${label}${result.success ? "" : `\n${z.prettifyError(result.error)}`}`);
}

const clinics = read("clinics.json");
const doctors = read("doctors.json");
check("clinics.json", z.array(S.Clinic), clinics);
check("doctors.json", z.array(S.Doctor), doctors);
check("users.json", z.array(S.User), read("users.json"));

for (const file of ["patients.json", "patients-v2.json"]) {
  const patients = read(file);
  check(file, z.array(S.Patient), patients);
  check(`${file}: clinics exist`, z.array(z.enum(clinics.map((c) => c.id))), patients.map((p) => p.clinicId));
  check(`${file}: doctors exist`, z.array(z.enum(doctors.map((d) => d.name))), patients.map((p) => p.referringDoctor));
  check(`${file}: therapy nights`, z.array(z.array(S.TherapyNight)), patients.map(nightsOf));
  check(`${file}: sleep studies`, z.array(S.SleepStudy.nullable()), patients.map(sleepStudyOf));
  check(`${file}: V1 profiles`, z.array(S.PatientProfile), patients.map(profileOf));
  check(`${file}: V1 files`, z.array(z.array(S.PatientFile)), patients.map(filesOf));
}
process.exit(failed ? 1 : 0);
