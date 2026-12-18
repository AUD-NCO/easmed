import AppShell from "@/components/AppShell";
import { getAlerts } from "@/lib/data";

export default async function AppLayout({ children }) {
  const alerts = await getAlerts();
  return <AppShell alerts={alerts}>{children}</AppShell>;
}
