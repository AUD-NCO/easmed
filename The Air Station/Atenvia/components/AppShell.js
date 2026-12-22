"use client";

// App frame: session, top bar, and the alerts shared by the bell, the dashboard banner and /v2/alerts.
// Alerts are worked out on the server (app/v2/(app)/layout.js) and passed in.
// Alerts are for the clinic picked in the top bar. New = raised in the last 3 days and not yet read.
// What's been read is kept in this browser until logging out, so every demo starts with the
// alerts showing. "New note from The Air Station" alerts are for doctors only.

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import TopNav from "@/components/TopNav";
import { TODAY } from "@/lib/format";
import { inClinic, useSession } from "@/lib/session";

const SessionContext = createContext(null);
export const useAppSession = () => useContext(SessionContext);

const READ_KEY = "atenvia.alertsRead";
const NEW_DAYS = 3;

export function clearAlertsRead() {
  try { localStorage.removeItem(READ_KEY); } catch {}
}

export default function AppShell({ alerts: allAlerts = [], children }) {
  const session = useSession();
  const [read, setRead] = useState([]);

  useEffect(() => {
    try { setRead(JSON.parse(localStorage.getItem(READ_KEY) || "[]")); } catch {}
  }, []);

  const alerts = useMemo(() => {
    if (!session.ready) return [];
    const forMe = (a) => !a.forDoctors || !session.isInternal;
    return allAlerts.filter((a) => inClinic(a.p, session.clinic) && forMe(a)).map((a) => ({
      ...a,
      unread: (TODAY - new Date(a.at)) / 864e5 <= NEW_DAYS && !read.includes(a.id),
    }));
  }, [allAlerts, session.ready, session.clinic, session.isInternal, read]);

  if (!session.ready) return null;

  const markRead = (ids) =>
    setRead((r) => {
      const next = [...new Set([...r, ...ids])];
      try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch {}
      return next;
    });

  const value = { ...session, alerts, unread: alerts.filter((a) => a.unread).length, markRead };

  return (
    <SessionContext.Provider value={value}>
      <TopNav session={value} />
      <main className="at-page">{children}</main>
    </SessionContext.Provider>
  );
}
