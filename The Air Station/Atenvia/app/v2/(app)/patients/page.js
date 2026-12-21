import { getPatients } from "@/lib/data";
import PatientsView from "./PatientsView";

export default async function PatientsPage({ searchParams }) {
  const { status = "all" } = await searchParams;
  const patients = await getPatients();
  return <PatientsView patients={patients} initialFilter={status} />;
}
