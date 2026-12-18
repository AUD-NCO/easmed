import { getMachines } from "@/lib/data";
import MachinesView from "./MachinesView";

export default async function MachinesPage({ searchParams }) {
  const { model = "", view = "" } = await searchParams;
  const { machines, waiting } = await getMachines();
  return <MachinesView machines={machines} waiting={waiting} initialModel={model} initialView={view} />;
}
