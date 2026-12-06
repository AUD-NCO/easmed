"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSession } from "@/components/AppShell";
import Status, { ComplianceBar } from "@/components/Status";
import { STATUS, hrs, num, timeAgo } from "@/lib/format";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "attention", label: "Needs attention", test: (p) => p.status === "non_compliant" || p.status === "dropped_off" },
  { id: "trial", label: "On trial", test: (p) => p.status === "trial" },
  { id: "compliant", label: "Compliant", test: (p) => p.status === "compliant" },
  { id: "awaiting_study", label: "Awaiting sleep study", test: (p) => p.status === "awaiting_study" },
];

const COLUMNS = [
  { id: "name", label: "Patient", get: (p) => p.name },
  { id: "status", label: "Status", get: (p) => STATUS[p.status].order },
  { id: "compliance", label: "Nights ≥ 4h", get: (p) => p.therapy?.compliancePct ?? -1 },
  { id: "usage", label: "Avg use", get: (p) => p.therapy?.avgUsageHrs ?? -1, align: "r" },
  { id: "ahi", label: "AHI on CPAP", get: (p) => p.therapy?.avgAhi ?? -1, align: "r" },
  { id: "device", label: "Device", get: (p) => p.device?.model ?? "" },
  { id: "doctor", label: "Referring doctor", get: (p) => p.referringDoctor },
  { id: "sync", label: "Last data", get: (p) => p.lastSync ?? "", align: "r" },
];

export default function PatientsView({ patients: all, initialFilter }) {
  const router = useRouter();
  const { clinic } = useAppSession();
  const [filter, setFilter] = useState(FILTERS.some((f) => f.id === initialFilter) ? initialFilter : "all");
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState({ id: "status", dir: 1 });

  const clinicPatients = all.filter((p) => p.clinicId === clinic.id);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const f = FILTERS.find((x) => x.id === filter);
    const col = COLUMNS.find((c) => c.id === sort.id);
    return clinicPatients
      .filter(f.test)
      .filter((p) => !brand || p.device?.brand === brand)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.id.includes(q))
      .sort((a, b) => {
        const va = col.get(a), vb = col.get(b);
        return (va > vb ? 1 : va < vb ? -1 : 0) * sort.dir;
      });
  }, [clinicPatients, filter, query, brand, sort]);

  function toggleSort(id) {
    setSort((s) => (s.id === id ? { id, dir: -s.dir } : { id, dir: 1 }));
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Patients</h1>
          <p className="sub">{clinic.name}</p>
        </div>
        <button className="btn btn-secondary btn-sm">Export list</button>
      </div>

      <div className="toolbar">
        <input className="input" type="search" placeholder="Search by name or patient ID" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="seg" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button key={f.id} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}<span className="count num">{clinicPatients.filter(f.test).length}</span>
            </button>
          ))}
        </div>
        <select className="select select-sm" style={{ width: 160, marginLeft: "auto" }} value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Device brand">
          <option value="">All devices</option>
          <option value="ResMed">ResMed</option>
          <option value="Löwenstein">Löwenstein</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.id} className={`sortable ${c.align || ""}`} onClick={() => toggleSort(c.id)} aria-sort={sort.id === c.id ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                  {c.label}{sort.id === c.id ? (sort.dir > 0 ? " ↑" : " ↓") : ""}
                </th>
              ))}
              <th aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={COLUMNS.length + 1} className="empty">No patients match these filters.</td></tr>
            )}
            {rows.map((p) => (
              <tr key={p.id} className="clickable" onClick={() => router.push(`/patients/${p.id}`)}>
                <td>
                  <Link href={`/patients/${p.id}`} className="name">{p.name}</Link>
                  <div className="xs muted">{p.sex === "M" ? "Male" : "Female"}, {p.age} · ID {p.id}</div>
                </td>
                <td><Status patient={p} /></td>
                <td><ComplianceBar pct={p.therapy?.compliancePct} /></td>
                <td className="r">{hrs(p.therapy?.avgUsageHrs)}</td>
                <td className="r">{num(p.therapy?.avgAhi)}</td>
                <td>
                  {p.device ? (
                    <>
                      <div>{p.device.model}</div>
                      <div className="xs muted">{p.device.brand}</div>
                    </>
                  ) : <span className="muted">—</span>}
                </td>
                <td>{p.referringDoctor}</td>
                <td className="r muted">{timeAgo(p.lastSync)}</td>
                <td className="chev" aria-hidden="true">›</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="xs muted" style={{ marginTop: 8 }}>
        Showing {rows.length} of {clinicPatients.length} patients. Compliance means 4 hours or more of CPAP use on at least 70% of nights.
      </p>
    </>
  );
}
