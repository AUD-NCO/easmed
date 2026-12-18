import { notFound } from "next/navigation";
import patients from "@/data/patients.json";
import PatientV1 from "./PatientV1";

export default async function V1PatientPage({ params, searchParams }) {
  const { id } = await params;
  const { tab = "card" } = await searchParams;
  const patient = patients.find((p) => p.id === id); // V1 keeps its own 15 patients
  if (!patient) notFound();
  return <PatientV1 patient={patient} initialTab={tab} />;
}
