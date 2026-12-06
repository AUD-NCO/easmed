"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import Status from "@/components/Status";
import UsageChart from "@/components/UsageChart";
import { useAppSession } from "@/components/AppShell";
import { formatDate, formatShortDate, hrs, num, timeAgo, initials } from "@/lib/format";

// Page layout, top to bottom:
// 1. Header: who the patient is, status, actions, key facts in one row.
// 2. Journey stepper: where the patient is in their care.
// 3. Two columns: data that changes (therapy, studies, reports) | notes panel, always open.

export default function PatientView({ patient: p, initialTab }) {
  const { user } = useAppSession();
  const [tab, setTab] = useState(["therapy", "sleep", "reports", "details"].includes(initialTab) ? initialTab : "therapy");
  const [notes, setNotes] = useState(p.notes);

  const TABS = [
    { id: "therapy", label: "Therapy" },
    { id: "sleep", label: "Sleep study" },
    { id: "reports", label: "Reports", count: p.reports.length },
    { id: "details", label: "Patient details" },
  ];

  return (
    <div className="pd">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/patients">Patients</Link><span>/</span><span>{p.name}</span>
      </nav>

      <header className="pd-head pd-card">
        <div className="pd-id">
          <span className="avatar">{initials(p.name)}</span>
          <div>
            <h1>{p.name}</h1>
            <div className="meta-row">
              <Status patient={p} />
              <span>{p.sex === "M" ? "Male" : "Female"}, {p.age}</span>
              <span className="muted">ID {p.id}</span>
            </div>
          </div>
          <div className="actions">
            <button className="btn btn-secondary btn-sm">Share with a colleague</button>
            <button className="btn btn-sm" disabled={!p.reports.length}>Download latest report</button>
          </div>
        </div>

        <dl className="facts">
          <div><dt>Stage</dt><dd>{stageLabel(p)}</dd></div>
          <div><dt>Diagnosis</dt><dd>{p.diagnosis ? `${p.diagnosis.severity} OSA · AHI ${p.diagnosis.ahi}` : "Sleep study pending"}</dd></div>
          <div><dt>CPAP device</dt><dd>{p.device ? `${p.device.brand} ${p.device.model}` : "—"}</dd></div>
          <div><dt>Mask</dt><dd>{p.mask ? `${p.mask.type} · ${p.mask.model} ${p.mask.size}` : "—"}</dd></div>
          <div><dt>Phone</dt><dd className="num">{p.phone}</dd></div>
          <div><dt>Referred by</dt><dd>{p.referringDoctor}, {formatShortDate(p.referredOn)}</dd></div>
        </dl>
      </header>

      <div className="pd-body">
      <section className="pd-main pd-card">
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
                {t.label}{t.count != null && <span className="count num">{t.count}</span>}
              </button>
            ))}
          </div>

          {tab === "therapy" && <Therapy p={p} notes={notes} />}
          {tab === "sleep" && <SleepStudy p={p} />}
          {tab === "reports" && <Reports p={p} />}
          {tab === "details" && <Details p={p} />}
      </section>

      <TimelinePanel p={p} notes={notes} user={user} onAdd={(n) => setNotes((x) => [...x, n])} />
      </div>
    </div>
  );
}

/* ---------- Journey helpers ---------- */
// patient.journey order: 0 referred, 1 sleep study, 2 mask fitting, 3 trial start,
// 4-6 day 3/10/17 check-ins (shown as The Air Station's notes, not milestones),
// 7 trial review, 8 long-term or stopped.
function stageLabel(p) {
  const j = p.journey;
  if (p.status === "awaiting_study") return `Sleep study due ${formatShortDate(j[1].date)}`;
  if (p.status === "trial") return `Trial since ${formatShortDate(j[3].date)}`;
  if (p.status === "dropped_off") return "Stopped using CPAP";
  return `On CPAP since ${formatShortDate(j[3].date)}`;
}

function journeyEvents(p) {
  const j = p.journey;
  const d = p.diagnosis;
  const review = { compliant: "met the goal", non_compliant: "below goal", dropped_off: "below goal" }[p.status];
  const items = [
    { i: 0, text: `Referred by ${p.referringDoctor}` },
    { i: 1, text: d ? `${d.studyType} done · AHI ${d.ahi}, ${d.severity.toLowerCase()} OSA` : null },
    { i: 2, text: p.mask ? `Mask fitted · ${p.mask.type.toLowerCase()}, ${p.mask.model} ${p.mask.size}` : null },
    { i: 3, text: p.device ? `CPAP trial started · ${p.device.brand} ${p.device.model}` : null },
    { i: 7, text: review ? `Trial review · ${review}` : null },
  ];
  const done = items
    .filter((x) => j[x.i]?.done && j[x.i].date && x.text)
    .map((x) => ({ kind: "event", id: `e${x.i}`, date: j[x.i].date, text: x.text }));
  const next = j.findIndex((s) => !s.done);
  const upcoming = next >= 0 && next < 8 && ![4, 5, 6].includes(next)
    ? { label: j[next].stage.replace(/ \(.+\)$/, ""), date: j[next].date }
    : p.status === "trial" ? { label: "Trial review", date: j[7].date } : null;
  return { done, upcoming };
}

/* ---------- Therapy tab: the data that changes every night ---------- */
function Therapy({ p, notes }) {
  const [range, setRange] = useState(30);
  const nights = useMemo(() => p.nights.slice(-range), [p.nights, range]);

  if (!p.therapy) {
    return <section className="card"><p className="empty">Therapy data will show here once the patient starts a CPAP trial.</p></section>;
  }

  const used = nights.filter((n) => n.hours > 0);
  const over4 = nights.filter((n) => n.hours >= 4).length;
  const pct = Math.round((over4 / nights.length) * 100);
  const avg = (arr, k) => (arr.length ? Math.round((arr.reduce((s, x) => s + (x[k] || 0), 0) / arr.length) * 10) / 10 : null);
  const leaks = used.map((n) => n.leak).sort((a, b) => a - b);
  const leak95 = leaks.length ? leaks[Math.min(leaks.length - 1, Math.floor(leaks.length * 0.95))] : null;
  const avgUse = avg(nights, "hours");
  const ahi = avg(used, "ahi");
  const alert = p.status === "non_compliant" || p.status === "dropped_off" || (p.status === "trial" && pct < 70);
  const fu = p.followUp;

  const headline =
    p.status === "dropped_off" ? "Stopped using CPAP"
    : p.status === "non_compliant" ? "Below goal"
    : p.status === "trial" ? (pct >= 70 ? "On track" : "Below goal so far")
    : "Meeting goal";
  const detail =
    p.status === "dropped_off" ? "No use in the last 2 weeks."
    : p.status === "trial" ? `Day ${p.trialDay} of 30-day trial. 4h or more on ${over4} of ${nights.length} nights.`
    : `4h or more on ${over4} of ${nights.length} nights.`;

  // Clinical thresholds used to flag values. Confirm with The Air Station before launch.
  const flags = {
    pct: pct < 70 ? "Below goal" : null,
    use: avgUse != null && avgUse < 4 ? "Low" : null,
    ahi: ahi == null ? null : ahi >= 10 ? "High" : ahi >= 5 ? "Borderline" : null,
    leak: leak95 != null && leak95 > 24 ? "High" : null,
  };

  return (
    <div className="stack">
      <div className="brief">
        <div className="brief-top">
          <h2 className={alert ? "flagged" : ""}>{headline}</h2>
          <div className="seg seg-sm" role="group" aria-label="Date range">
            {[7, 30].map((r) => (
              <button key={r} aria-pressed={range === r} onClick={() => setRange(r)}>Last {r} days</button>
            ))}
          </div>
        </div>
        <p className="brief-detail">{detail}</p>
        {fu && (
          <dl className="brief-rows">
            <div><dt>Likely cause</dt><dd>{fu.cause}</dd></div>
            <div><dt>The Air Station</dt><dd>{fu.action} <span className="muted">· {fu.by}, {timeAgo(fu.updatedAt)}</span></dd></div>
          </dl>
        )}
      </div>

      <div className="metrics">
        <Metric label="Nights with 4h or more" value={`${pct}%`} hint="Goal 70%" flag={flags.pct} />
        <Metric label="Average use" value={hrs(avgUse)} hint="Per night" flag={flags.use} />
        <Metric label="AHI on CPAP" value={num(ahi)} hint={`Baseline ${p.diagnosis?.ahi}`} flag={flags.ahi} />
        <Metric label="Mask leak, 95th" value={num(leak95)} hint="L / min" flag={flags.leak} />
      </div>

      <div>
        <UsageChart nights={nights} height={130} />
        <p className="xs muted" style={{ marginTop: 4 }}>
          Solid bar: 4h or more. Outline: under 4h. Dashed line: 4h goal. Data from {p.device.cloud}, {timeAgo(p.lastSync)}.
        </p>
      </div>
    </div>
  );
}

function Metric({ label, value, hint, flag }) {
  return (
    <div className={`metric ${flag ? "is-flagged" : ""}`}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
      <div className="hint">{flag ? <span className="flag">{flag}</span> : null}{flag ? " · " : ""}{hint}</div>
    </div>
  );
}

function SleepStudy({ p }) {
  const d = p.diagnosis;
  if (!d) return <section className="card"><p className="empty">The sleep study has not been done yet.</p></section>;
  const study = p.reports.find((r) => r.kind === "Sleep study");
  return (
    <div className="stack">
      <section className="card">
        <div className="card-head">
          <span className="sub">{d.studyType} · {d.vendor} · {formatDate(d.date)}</span>
          <span className="tag">{d.severity} OSA</span>
        </div>
        <div className="metrics">
          <div className="metric"><div className="label">AHI</div><div className="value">{d.ahi}</div><div className="hint">Events / hr</div></div>
          <div className="metric"><div className="label">ODI</div><div className="value">{d.odi}</div><div className="hint">Desaturations / hr</div></div>
          <div className="metric"><div className="label">Lowest SpO2</div><div className="value">{d.lowestSpo2}%</div><div className="hint">During study</div></div>
          <div className="metric"><div className="label">Total sleep time</div><div className="value">{hrs(d.totalSleepHrs)}</div><div className="hint">Recorded</div></div>
        </div>
        <div className="card-body chart-area">
          <div className="small muted" style={{ marginBottom: 8 }}>Hypnogram</div>
          <div className="placeholder">Sleep stages over the night, once vendor data is available</div>
        </div>
      </section>
      {study && <section className="card"><FileRow r={study} /></section>}
    </div>
  );
}

function Reports({ p }) {
  return (
    <section className="card">
      <div className="card-head">
        <span className="sub">Shared by The Air Station</span>
        <button className="btn btn-secondary btn-sm">Request a report</button>
      </div>
      <div style={{ borderTop: "1px solid var(--line)" }}>
        {p.reports.length === 0 && <p className="empty">No reports yet.</p>}
        {[...p.reports].sort((a, b) => b.date.localeCompare(a.date)).map((r) => <FileRow key={r.id} r={r} />)}
      </div>
    </section>
  );
}

function FileRow({ r }) {
  return (
    <div className="file">
      <span className="file-icon">{r.format}</span>
      <div className="grow">
        <div style={{ fontWeight: 500 }}>{r.title}</div>
        <div className="xs muted">{r.kind} · {r.source} · {formatDate(r.date)}</div>
      </div>
      <button className="btn btn-secondary btn-sm">View</button>
      <button className="btn btn-ghost btn-sm">Download</button>
    </div>
  );
}

function Details({ p }) {
  return (
    <section className="card">
      <div className="details-grid">
        <div>
          <h3>Contact</h3>
          <dl className="kv">
            <div><dt>Date of birth</dt><dd>{formatDate(p.dob)}</dd></div>
            <div><dt>Phone</dt><dd className="num">{p.phone}</dd></div>
            <div><dt>Email</dt><dd>{p.email}</dd></div>
          </dl>
        </div>
        <div>
          <h3>Referral</h3>
          <dl className="kv">
            <div><dt>Referring doctor</dt><dd>{p.referringDoctor}</dd></div>
            <div><dt>Referred on</dt><dd>{formatDate(p.referredOn)}</dd></div>
          </dl>
        </div>
        <div>
          <h3>Equipment</h3>
          {p.device ? (
            <dl className="kv">
              <div><dt>CPAP device</dt><dd>{p.device.brand} {p.device.model}</dd></div>
              <div><dt>Serial number</dt><dd className="num">{p.device.serial}</dd></div>
              <div><dt>Mask</dt><dd>{p.mask.model} · {p.mask.type} · size {p.mask.size}</dd></div>
              <div><dt>Pressure range</dt><dd>{p.therapy?.pressureRange}</dd></div>
              <div><dt>Data source</dt><dd>{p.device.cloud}</dd></div>
            </dl>
          ) : <p className="small muted">Assigned after the sleep study and mask fitting.</p>}
        </div>
      </div>
    </section>
  );
}

/* ---------- Timeline panel: journey events + notes, oldest to newest, input pinned ---------- */
function TimelinePanel({ p, notes, user, onAdd }) {
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all");
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [notes.length, filter]);

  function submit(e) {
    e?.preventDefault();
    if (!text.trim()) return;
    onAdd({ id: `local-${Date.now()}`, author: user.name, org: "Clinic", role: user.role, date: new Date().toISOString(), body: text.trim() });
    setText("");
  }

  const { done, upcoming } = journeyEvents(p);
  const noteItems = notes.map((n) => ({ ...n, kind: "note" }));
  const items = (filter === "all" ? [...done, ...noteItems] : noteItems)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <aside className="notes-panel pd-card" aria-label="Timeline and notes">
      <div className="np-head">
        <h2>Timeline</h2>
        <div className="seg seg-sm" role="group" aria-label="Show">
          <button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</button>
          <button aria-pressed={filter === "notes"} onClick={() => setFilter("notes")}>Notes</button>
        </div>
      </div>

      <ol className="np-list tl" ref={listRef}>
        {items.length === 0 && <li className="small muted">No notes yet. Write the first one below.</li>}
        {items.map((it) =>
          it.kind === "event" ? (
            <li key={it.id} className="tl-item tl-event">
              <span className="tl-mark"><i /></span>
              <span className="small">{it.text}<span className="xs muted"> · {formatShortDate(it.date)}</span></span>
            </li>
          ) : (
            <li key={it.id} className={`tl-item np-note ${it.org === "Clinic" ? "mine" : ""}`}>
              <div className="np-meta">
                <span className="avatar">{initials(it.author)}</span>
                <span>
                  <strong className="small">{it.author}</strong>
                  <span className="xs muted" style={{ display: "block" }}>{it.org === "Clinic" ? it.role : "The Air Station"} · {formatShortDate(it.date)}</span>
                </span>
              </div>
              <p className="small">{it.body}</p>
            </li>
          )
        )}
        {filter === "all" && upcoming && (
          <li className="tl-item tl-event tl-next">
            <span className="tl-mark"><i /></span>
            <span className="small">Next · {upcoming.label}{upcoming.date && <span className="xs"> · due {formatShortDate(upcoming.date)}</span>}</span>
          </li>
        )}
      </ol>

      <form className="np-compose" onSubmit={submit}>
        <textarea
          className="textarea"
          rows={3}
          placeholder="Write a note, shared with The Air Station team"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e); }}
        />
        <div className="row">
          <span className="xs muted">⌘ Enter to post</span>
          <button className="btn btn-sm" type="submit" disabled={!text.trim()}>Post note</button>
        </div>
      </form>
    </aside>
  );
}
