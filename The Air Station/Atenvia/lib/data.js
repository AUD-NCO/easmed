// Data layer for the prototype.
// Every screen reads data through these functions only. To connect real APIs,
// replace the bodies below with fetch calls; the return shapes are the contract
// the UI expects (see /data/*.json for examples).

import patients from "@/data/patients.json";
import clinics from "@/data/clinics.json";
import users from "@/data/users.json";

export async function getUsers() {
  return users;
}

export async function getClinics() {
  return clinics;
}

export async function getPatients({ clinicId } = {}) {
  return clinicId ? patients.filter((p) => p.clinicId === clinicId) : patients;
}

export async function getPatient(id) {
  return patients.find((p) => p.id === id) || null;
}

