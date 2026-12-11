// Data layer for the prototype.
// Patient screens read patient data through these functions. To connect real APIs,
// replace the bodies below with fetch calls; the return shapes are the contract
// the UI expects (see /data/*.json for examples).

import patients from "@/data/patients.json";

export async function getPatients({ clinicId } = {}) {
  return clinicId ? patients.filter((p) => p.clinicId === clinicId) : patients;
}

export async function getPatient(id) {
  return patients.find((p) => p.id === id) || null;
}

