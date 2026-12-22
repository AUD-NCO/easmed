import { notFound } from "next/navigation";
import { getPatient } from "@/lib/data";
import PatientView from "./PatientView";

export default async function PatientPage({ params, searchParams }) {
  const { id } = await params;
  const { tab = "therapy", note = null } = await searchParams;
  const patient = await getPatient(id);
  if (!patient) notFound();
  return <PatientView patient={patient} initialTab={tab} focusNote={note} />;
}
