"use client";

// Dashboard for both personas. Every number leads to patients someone can act on.
// Rates and trends (e.g. compliance %) belong to clinic or hospital level views, not here.
//   1. Where are my patients?   → four cards in journey order (22 Dec dashboard review with Pam and
//                                  Andrew): Screening, Sleep study, Therapy, and All. A line under each
//                                  says what it holds, so "long-term" can't be read two ways.
//   2. Who's in each group?     → one table per group, with the same columns as that tab on Patients
//                                  (lib/pathway.js), each its 5 most urgent with "See all".
//   3. The Air Station team only: machines in use, and the doctors on the panel.
// The greeting changes with the time of day and isn't the same every time.
// The Air Station team only: new alerts show as a banner on top that opens the alerts (Dr Riane: a
// banner must lead somewhere). Doctors get no alerts in version 1 (22 Dec review).
// With nothing new, or the banner closed, a quiet line still leads to every alert, so they never vanish.
//
// Carbon only: Grid/Column, ClickableTile, Table (size lg) in TableContainer, IconButton (tooltip), Link.
// The at-* classes come from app/carbon.scss (Carbon type and spacing tokens).

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ClickableTile,
  Column,
  Grid,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  ActionableNotification,
  IconButton,
} from "@carbon/react";
import { ArrowRight, Asleep, ChartLine, Information, ListChecked, Notification, Stethoscope, UserMultiple } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, timeAgo } from "@/lib/format";
import { inClinic } from "@/lib/session";
import { GROUPS, columnsOf, groupOf, stageOrder } from "@/lib/pathway";
import doctorsData from "@/data/doctors.json";
import PathwayCell from "@/components/PathwayCell";

const isBehind = (p) => p.status === "trial" && !!p.followUp;

// A greeting for the time of day, picked at random so it isn't the same every visit.
const GREETINGS = {
  morning: ["Good morning", "Morning", "Hope your morning's going well"],
  afternoon: ["Good afternoon", "Afternoon", "Hope your afternoon's going well"],
  evening: ["Good evening", "Evening", "Hope your day went well"],
  night: ["Working late", "Good evening", "Still at it"],
};
function greeting(now = new Date()) {
  const h = now.getHours();
  const list = GREETINGS[h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 22 ? "evening" : "night"];
  return list[Math.floor(Math.random() * list.length)];
}

// Each table's most urgent first.
//   Screening: waiting on the patient's response first, then the soonest consultation.
//   Sleep study: results in (severe first), then the soonest sleep test.
//   Therapy: lowest usage first; patients who haven't started a trial yet after.
const SEVERITY = { Severe: 0, Moderate: 1, Mild: 2, Normal: 3 };
const URGENT = {
  screening: (a, b) => (a.screening.status === "Completed") - (b.screening.status === "Completed") || a.screening.consultOn.localeCompare(b.screening.consultOn),
  sleep_study: (a, b) => stageOrder(b) - stageOrder(a) || (SEVERITY[a.diagnosis?.severity] ?? 9) - (SEVERITY[b.diagnosis?.severity] ?? 9) || (a.studyBooking?.date ?? "").localeCompare(b.studyBooking?.date ?? ""),
  therapy: (a, b) => (a.therapy?.compliancePct ?? 101) - (b.therapy?.compliancePct ?? 101) || stageOrder(a) - stageOrder(b),
};
const DESCRIPTION = {
  screening: "Waiting on the patient first",
  sleep_study: "Results in first, severe first",
  therapy: "Lowest usage first",
};
const ICONS = { screening: ListChecked, sleep_study: Asleep, therapy: Stethoscope };

export default function DashboardView({ patients: all }) {
  const router = useRouter();
  const { user, clinic, isInternal, alerts, unread } = useAppSession();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [hello] = useState(greeting); // once per visit; the app shell only renders in the browser
  const patients = all.filter((p) => inClinic(p, clinic));
  const go = (href) => router.push(href);

  const lastSync = patients.map((p) => p.lastSync).filter(Boolean).sort().pop();
  const inGroup = (id) => patients.filter((p) => groupOf(p) === id);
  const onCpap = patients.filter((p) => ["Active therapy trial", "Therapy adoption"].includes(p.stage) && p.therapy);
  const compliant = onCpap.filter((p) => p.therapy.compliancePct >= 70);

  // Journey order: screening → sleep study → therapy, then everyone.
  const tiles = [
    ...GROUPS.map((g) => ({ key: g.id, icon: ICONS[g.id], label: g.label, value: inGroup(g.id).length, note: g.note })),
    { key: "all", icon: UserMultiple, label: "All", value: patients.length, note: `Every patient at ${clinic.name}` },
    // Compliance (22 Dec review, a selling point for doctors): of the patients on CPAP now (on a trial
    // or bought a machine), how many use it 4h or more on 70% of the last 30 nights.
    {
      key: "compliance",
      href: "therapy",
      icon: ChartLine,
      label: "Compliance",
      value: onCpap.length ? `${Math.round((compliant.length / onCpap.length) * 100)}%` : "—",
      note: `${compliant.length} of ${onCpap.length} on CPAP use it 4h+ on 70% of nights`,
    },
  ];

  // Same table pattern and columns as the patient list. Each table shows its most urgent patients
  // only; "See all" opens that tab on Patients.
  const LIMIT = 5;
  const table = (g) => {
    const rows = inGroup(g.id).sort(URGENT[g.id]);
    const columns = columnsOf(g.id);
    return (
      <TableContainer
        title={g.label}
        description={
          <>
            <span>{DESCRIPTION[g.id]}. </span>
            {rows.length > LIMIT
              ? `Showing the ${LIMIT} most urgent of ${rows.length}.`
              : `${rows.length} patient${rows.length === 1 ? "" : "s"}.`}
          </>
        }
      >
        <Table size="lg">
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableHeader key={c.key}>
                  {c.info ? (
                    <span className="at-th-info">
                      {c.header}
                      <IconButton kind="ghost" size="sm" align="bottom" label={c.info}>
                        <Information />
                      </IconButton>
                    </span>
                  ) : c.header}
                </TableHeader>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow><TableCell colSpan={columns.length}>No patients in {g.label.toLowerCase()}.</TableCell></TableRow>
            )}
            {rows.slice(0, LIMIT).map((p) => (
              <TableRow key={p.id} className="at-row-link" onClick={() => go(`/v2/patients/${p.id}`)}>
                {columns.map((c) => <TableCell key={c.key}>{c.key === "name" ? name(p) : <PathwayCell column={c} p={p} />}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {rows.length > LIMIT && (
          <div className="at-table-more">
            <Link href={`/v2/patients?status=${g.id}`} onClick={(e) => { e.preventDefault(); go(`/v2/patients?status=${g.id}`); }} renderIcon={ArrowRight}>
              See all {rows.length}
            </Link>
          </div>
        )}
      </TableContainer>
    );
  };

  // Tables for the internal blocks: plain rows, nothing to click into.
  // Same pattern as the patient tables: at most 5 rows, "See all" to the full page.
  const plainTable = ({ title, description, headers, rows, empty, href }) => (
    <TableContainer
      title={title}
      description={
        <>
          {description && <span>{description}. </span>}
          {rows.length > LIMIT ? `Showing ${LIMIT} of ${rows.length}.` : ""}
        </>
      }
    >
      <Table size="lg">
        <TableHead>
          <TableRow>
            {headers.map((h) => <TableHeader key={h}>{h}</TableHeader>)}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow><TableCell colSpan={headers.length}>{empty}</TableCell></TableRow>
          )}
          {rows.slice(0, LIMIT).map((r) => (
            <TableRow key={r[0]}>
              {r.map((c, i) => <TableCell key={headers[i]}>{c}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="at-table-more">
        <Link href={href} onClick={(e) => { e.preventDefault(); go(href); }} renderIcon={ArrowRight}>
          {rows.length > LIMIT ? `See all ${rows.length}` : "See all"}
        </Link>
      </div>
    </TableContainer>
  );

  // Machines out with patients (trial and long-term, not those who stopped), by model.
  const soon = (d) => d && (new Date(d) - TODAY) / 864e5 <= 30;
  const machines = Object.values(
    patients
      .filter((p) => p.device && p.status !== "dropped_off")
      .reduce((acc, p) => {
        const k = `${p.device.brand} ${p.device.model}`;
        acc[k] ??= { name: k, cloud: p.device.cloud, inUse: 0, onTrial: 0, serviceSoon: 0 };
        acc[k].inUse += 1;
        if (p.status === "trial") acc[k].onTrial += 1;
        if (soon(p.serviceDue)) acc[k].serviceSoon += 1;
        return acc;
      }, {})
  ).sort((a, b) => b.serviceSoon - a.serviceSoon || b.inUse - a.inUse); // service due first

  // Doctors at the chosen clinic(s), with how many of their patients need attention.
  const panel = doctorsData
    .filter((d) => clinic.id === "all" || d.clinicIds.includes(clinic.id))
    .map((d) => {
      const mine = patients.filter((p) => p.referringDoctor === d.name);
      return { ...d, patients: mine.length, attention: mine.filter((p) => ["non_compliant", "dropped_off"].includes(p.status) || isBehind(p)).length };
    })
    .sort((a, b) => b.attention - a.attention || b.patients - a.patients);

  const name = (p) => (
    <Link href={`/v2/patients/${p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); go(`/v2/patients/${p.id}`); }}>
      {p.name}
    </Link>
  );

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-page-head">
          <div className="at-stack-02">
            <h1 className="at-page-title">{hello}, {user.name}</h1>
            <p className="at-body">{clinic.name} · {patients.length} patients</p>
          </div>
          <p className="at-helper">Device data updated {timeAgo(lastSync)}</p>
        </div>
      </Column>

      {/* Alerts: The Air Station team only. Notifications are out of scope for doctors in version 1
          (22 Dec dashboard review). */}
      {!isInternal ? null : bannerOpen && unread > 0 ? (
        <Column sm={4} md={8} lg={16}>
          <div className="at-banner">
            <ActionableNotification
              kind="warning"
              inline
              hasFocus={false}
              title={`${unread} new alert${unread === 1 ? "" : "s"} to review`}
              subtitle={[...new Set(alerts.filter((a) => a.unread).map((a) => a.type))].join(" · ")}
              actionButtonLabel="Review alerts"
              onActionButtonClick={() => go("/v2/alerts")}
              onCloseButtonClick={() => setBannerOpen(false)}
            />
          </div>
        </Column>
      ) : (
        <Column sm={4} md={8} lg={16}>
          <p className="at-cluster at-body at-banner">
            <Notification size={16} aria-hidden="true" />
            {unread > 0 ? `${unread} new alert${unread === 1 ? "" : "s"}` : "No new alerts"}
            {alerts.length > 0 && (
              <Link href="/v2/alerts" onClick={(e) => { e.preventDefault(); go("/v2/alerts"); }}>
                See all {alerts.length} alerts
              </Link>
            )}
          </p>
        </Column>
      )}

      {/* 1. Counts: four cards in one row, in journey order */}
      <Column sm={4} md={8} lg={16}>
      <div className="at-tiles">
      {tiles.map((t) => (
          <ClickableTile
            key={t.key}
            href={`/v2/patients?status=${t.href ?? t.key}`}
            onClick={(e) => { e.preventDefault(); go(`/v2/patients?status=${t.href ?? t.key}`); }}
            renderIcon={ArrowRight}
            className="at-fill"
          >
            <div className="at-stack-02">
              <p className="at-cluster at-body"><t.icon size={20} className="at-tile-icon" aria-hidden="true" />{t.label}</p>
              <p className="at-tile-value">{t.value}</p>
              <p className="at-helper">{t.note}</p>
            </div>
          </ClickableTile>
      ))}
      </div>
      </Column>

      {/* 2. One table per group, in journey order */}
      {GROUPS.map((g) => (
        <Column key={g.id} sm={4} md={8} lg={16} className="at-section">
          {table(g)}
        </Column>
      ))}

      {/* 3. The Air Station team only: same single column and pattern as the tables above */}
      {isInternal && (
        <>
          <Column sm={4} md={8} lg={16} className="at-section">
            {plainTable({
              title: "Machines in use",
              description: "CPAP machines out with patients now, service due first",
              headers: ["Machine", "Data from", "In use", "On trial", "Service due in 30 days"],
              rows: machines.map((m) => [m.name, m.cloud, m.inUse, m.onTrial, m.serviceSoon || "—"]),
              empty: "No machines out.",
              href: "/v2/machines",
            })}
          </Column>
          <Column sm={4} md={8} lg={16} className="at-section">
            {plainTable({
              title: "Doctors on the panel",
              description: "Most patients needing attention first",
              headers: ["Doctor", "Patients", "Need attention", "Status"],
              rows: panel.map((d) => [d.name, d.patients, d.attention || "—", d.status]),
              empty: "No doctors yet.",
              href: "/v2/doctors",
            })}
          </Column>
        </>
      )}
    </Grid>
  );
}
