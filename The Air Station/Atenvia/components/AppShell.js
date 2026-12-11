"use client";

import { createContext, useContext } from "react";
import TopNav from "@/components/TopNav";
import { useSession } from "@/lib/session";

const SessionContext = createContext(null);
export const useAppSession = () => useContext(SessionContext);

export default function AppShell({ children }) {
  const session = useSession();
  if (!session.ready) return null;

  return (
    <SessionContext.Provider value={session}>
      <TopNav session={session} />
      <main className="at-page">{children}</main>
    </SessionContext.Provider>
  );
}
