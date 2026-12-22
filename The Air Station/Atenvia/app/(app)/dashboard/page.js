import { getPatients } from "@/lib/data";
import DashboardView from "./DashboardView";

export default async function DashboardPage() {
  // Real API: fetch only the signed-in clinic's patients server-side.
  const patients = await getPatients();
  return <DashboardView patients={patients} />;
}
