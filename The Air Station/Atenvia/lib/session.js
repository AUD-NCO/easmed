"use client";
// Fake session for the prototype. Replace with real auth (e.g. NextAuth or the
// backend's token) — screens only use useSession() and the shape it returns.
//
// Two personas (Dec 2026):
//   doctor   - sees patients at their clinics, one clinic at a time.
//   internal - The Air Station team: every clinic ("All clinics" by default), plus Doctors.

import { useEffect, useState } from "react";
import users from "@/data/users.json";
import clinics from "@/data/clinics.json";

const KEY = "atenvia.session";
export const ALL_CLINICS = { id: "all", name: "All clinics" };

// Whether a patient belongs to the clinic picked in the top bar.
export const inClinic = (p, clinic) => clinic.id === ALL_CLINICS.id || p.clinicId === clinic.id;

export function signIn(userId) {
  const user = users.find((u) => u.id === userId);
  if (!user) return null;
  const session = { userId: user.id, clinicId: user.persona === "internal" ? ALL_CLINICS.id : user.clinicIds[0] };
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
    setSession(read() || signIn(users[0].id));
  }, []);

  if (!session) return { ready: false };

  const user = users.find((u) => u.id === session.userId) || users[0];
  const own = clinics.filter((c) => user.clinicIds.includes(c.id));
  const isInternal = user.persona === "internal";
  const userClinics = isInternal ? [ALL_CLINICS, ...own] : own;
  const clinic = userClinics.find((c) => c.id === session.clinicId) || userClinics[0];

  return {
    ready: true,
    user,
    isInternal,
    clinic,
    clinics: userClinics,
    switchClinic(clinicId) {
      const next = { ...session, clinicId };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      setSession(next);
    },
  };
}
