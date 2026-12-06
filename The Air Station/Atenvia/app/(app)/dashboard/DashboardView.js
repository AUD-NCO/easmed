"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppSession } from "@/components/AppShell";
import Status, { ComplianceBar } from "@/components/Status";
import { hrs, timeAgo } from "@/lib/format";

export default function DashboardView({ patients: all }) {
  const router = useRouter();
  const { user, clinic } = useAppSession();
  const patients = all.filter((p) => p.clinicId === clinic.id);

  const attention = patients
    .filter((p) => p.status === "non_compliant" || p.status === "dropped_off")
    .sort((a, b) => (a.therapy?.compliancePct ?? 0) - (b.therapy?.compliancePct ?? 0));
  const trials = patients.filter((p) => p.status === "trial").sort((a, b) => b.trialDay - a.trialDay);
  const compliant = patients.filter((p) => p.status === "compliant");
  const awaiting = patients.filter((p) => p.status === "awaiting_study");
  const lastSync = patients.map((p) => p.lastSync).filter(Boolean).sort().pop();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Good morning, {user.name}</h1>
          <p className="sub">{clinic.name} · {patients.length} patients</p>
        </div>
        <span className="sync-note">Device data synced {timeAgo(lastSync)}</span>
      </div>

      <div className="stats">
        {[
          { filter: "attention", label: "Need attention", value: attention.length, hint: "Non-compliant or stopped using CPAP" },
          { filter: "trial", label: "On CPAP trial", value: trials.length, hint: "30-day trial with The Air Station" },
          { filter: "compliant", label: "Compliant", value: compliant.length, hint: "4h or more on at least 70% of nights" },
          { filter: "awaiting_study", label: "Awaiting sleep study", value: awaiting.length, hint: "Referred, study not done yet" },
        ].map((s) => (
          <Link key={s.filter} href={`/patients?status=${s.filter}`} className="stat stat-link">
            <span className="label">{s.label}<span className="arrow" aria-hidden="true">→</span></span>
            <span className="value">{s.value}</span>
            <span className="hint">{s.hint}</span>
          </Link>
        ))}
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Needs attention</h2>
              <p className="sub">Used CPAP for 4 hours or more on fewer than 70% of nights</p>
            </div>
            <Link href="/patients?status=attention" className="btn btn-secondary btn-sm">View all</Link>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Status</th>
                  <th>Nights ≥ 4h (30 days)</th>
                  <th className="r">Avg use</th>
                  <th className="r">Last night</th>
                  <th aria-hidden="true" />
                </tr>
              </thead>
              <tbody>
                {attention.length === 0 && (
                  <tr><td colSpan={6} className="empty">No patients need attention right now.</td></tr>
                )}
                {attention.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => router.push(`/patients/${p.id}`)}>
                    <td>
                      <Link href={`/patients/${p.id}`} className="name">{p.name}</Link>
                      <div className="xs muted">{p.device.brand} · {p.mask.type} mask</div>
                    </td>
                    <td><Status patient={p} /></td>
                    <td><ComplianceBar pct={p.therapy.compliancePct} /></td>
                    <td className="r">{hrs(p.therapy.avgUsageHrs)}</td>
                    <td className="r">{hrs(p.therapy.lastNight?.hours)}</td>
                    <td className="chev" aria-hidden="true">›</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-head">
              <h2>Trials in progress</h2>
              <span className="sub">{trials.length} patients</span>
            </div>
            <div className="table-wrap">
              <table className="data">
                <tbody>
                  {trials.length === 0 && <tr><td className="empty">No trials running.</td></tr>}
                  {trials.map((p) => (
                    <tr key={p.id} className="clickable" onClick={() => router.push(`/patients/${p.id}`)}>
                      <td>
                        <Link href={`/patients/${p.id}`} className="name">{p.name}</Link>
                        <div className="xs muted">Day {p.trialDay} of 30</div>
                      </td>
                      <td className="r"><ComplianceBar pct={p.therapy.compliancePct} /></td>
                      <td className="chev" aria-hidden="true">›</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
