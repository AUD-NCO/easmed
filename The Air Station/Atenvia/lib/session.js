"use client";
// Fake session for the prototype. Replace with real auth (e.g. NextAuth or the
// backend's token) — screens only use useSession() and the shape it returns.

import { useEffect, useState } from "react";
import users from "@/data/users.json";
import clinics from "@/data/clinics.json";

const KEY = "atenvia.session";

export function signIn(userId) {
  const user = users.find((u) => u.id === userId);
  if (!user) return null;
  const session = { userId: user.id, clinicId: user.clinicIds[0] };
  try { localStorage.setItem(KEY, JSON.stringify(session)); } catch {}
  return session;
}

export function signOut() {
  try { localStorage.removeItem(KEY); } catch {}
}

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
}

export function useSession() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    // Default to the first demo user so deep links work without logging in.
    setSession(read() || signIn("u1"));
  }, []);

  if (!session) return { ready: false };

  const user = users.find((u) => u.id === session.userId);
  const userClinics = clinics.filter((c) => user.clinicIds.includes(c.id));
  const clinic = userClinics.find((c) => c.id === session.clinicId) || userClinics[0];

  return {
    ready: true,
    user,
    clinic,
    clinics: userClinics,
    switchClinic(clinicId) {
      const next = { ...session, clinicId };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      setSession(next);
    },
  };
}
