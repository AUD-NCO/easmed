import { getDoctorCounts } from "@/lib/data";
import DoctorsView from "./DoctorsView";

export default async function DoctorsPage() {
  return <DoctorsView counts={await getDoctorCounts()} />;
}
