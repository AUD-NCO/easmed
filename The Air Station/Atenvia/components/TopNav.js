"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/session";
import { initials } from "@/lib/format";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/patients", label: "Patients" },
];

export default function TopNav({ session }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { user, clinic, clinics, switchClinic } = session;

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <Link href="/dashboard" className="logo"><span className="logo-mark" />Atenvia</Link>

        <nav className="topnav-links" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="topnav-right">
          {clinics.length > 1 ? (
            <select className="select clinic-switch" aria-label="Clinic" value={clinic.id} onChange={(e) => switchClinic(e.target.value)}>
              {clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          ) : (
            <span className="small muted">{clinic.name}</span>
          )}

          <div className="user-menu">
            <button className="user-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
              <span className="avatar">{initials(user.name)}</span>
              <span className="who">
                <span className="small" style={{ display: "block", fontWeight: 500 }}>{user.name}</span>
                <span className="xs muted">{user.role}</span>
              </span>
            </button>
            {open && (
              <div className="menu" onMouseLeave={() => setOpen(false)}>
                <button onClick={() => setOpen(false)}>Account settings</button>
                <button onClick={() => { signOut(); router.push("/"); }}>Sign out</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
