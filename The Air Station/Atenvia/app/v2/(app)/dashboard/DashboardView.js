"use client";

// Dashboard for both personas. Every number leads to patients someone can act on.
// Rates and trends (e.g. compliance %) belong to clinic or hospital level views, not here.
//   1. Where are my patients?          → counts in journey order
//   2. Who isn't using CPAP enough?    → not compliant, and why
//   3. What's happening to the rest?   → waiting to start CPAP (sleep test done, moderate or severe:
//                                          who to start first, Dia, 22 Dec review), on a CPAP trial,
//                                          waiting for a sleep test
//   4. The Air Station team only: machines in use, and the doctors on the panel.
// New alerts show as a banner on top that opens the alerts (Dr Riane: a banner must lead somewhere).
// With nothing new, or the banner closed, a quiet line still leads to every alert, so they never vanish.
// Layout: one column, most urgent first (below goal, waiting to start CPAP, on trial, waiting for a
// sleep test), each table its 5 most urgent
// patients with "See all" to the filtered Patients list. The Air Station team: machines and doctors
// below, in the same single column and pattern.
//
// Carbon only: Grid/Column, ClickableTile, Table (size lg) in TableContainer, Link.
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
} from "@carbon/react";
import { ArrowRight, Calendar, CheckmarkOutline, Hourglass, Notification, Stethoscope, WarningAlt } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatShortDate, num, timeAgo } from "@/lib/format";
import { inClinic } from "@/lib/session";
import { reasonOf } from "@/lib/clinical";
import doctorsData from "@/data/doctors.json";
import StatusLabel from "@/components/StatusLabel";

const daysSince = (d) => Math.round((TODAY - new Date(d)) / 864e5);
const isLongTerm = (p) => ["compliant", "non_compliant", "dropped_off"].includes(p.status);
const isBehind = (p) => p.status === "trial" && !!p.followUp;

export default function DashboardView({ patients: all }) {
  const router = useRouter();
  const { user, clinic, isInternal, alerts, unread } = useAppSession();
  const [bannerOpen, setBannerOpen] = useState(true);
  const patients = all.filter((p) => inClinic(p, clinic));
  const go = (href) => router.push(href);

  const longTerm = patients.filter(isLongTerm);
  const compliant = longTerm.filter((p) => p.status === "compliant");
  const notCompliant = longTerm
    .filter((p) => p.status !== "compliant")
    .sort((a, b) => (a.therapy?.compliancePct ?? 0) - (b.therapy?.compliancePct ?? 0));
  const trials = patients
    .filter((p) => p.status === "trial")
    .sort((a, b) => isBehind(b) - isBehind(a) || b.trialDay - a.trialDay);
  // Severe first, then the highest AHI, then the longest since the sleep test.
  const toStart = patients
    .filter((p) => p.status === "awaiting_trial")
    .sort((a, b) =>
      (b.diagnosis.severity === "Severe") - (a.diagnosis.severity === "Severe") ||
      a.trialBooking.booked - b.trialBooking.booked ||
      b.diagnosis.ahi - a.diagnosis.ahi);
  const waiting = patients
    .filter((p) => p.status === "awaiting_study")
    .sort((a, b) => a.studyBooking.booked - b.studyBooking.booked || daysSince(b.referredOn) - daysSince(a.referredOn));

  const notBooked = waiting.filter((p) => !p.studyBooking.booked).length;
  const behind = trials.filter(isBehind).length;
  const severeToStart = toStart.filter((p) => p.diagnosis.severity === "Severe").length;
  const lastSync = patients.map((p) => p.lastSync).filter(Boolean).sort().pop();

  // Journey order: sleep test → trial → long-term, then the ones who need a doctor's eye.
  const tiles = [
    { key: "awaiting_study", icon: Hourglass, label: "Waiting for sleep test", value: waiting.length, note: notBooked ? `${notBooked} not booked yet` : "All booked" },
    { key: "awaiting_trial", icon: Stethoscope, label: "Waiting to start CPAP", value: toStart.length, note: toStart.length ? `${severeToStart} with severe sleep apnoea` : "No one waiting" },
    { key: "trial", icon: Calendar, label: "On CPAP trial", value: trials.length, note: behind ? `${behind} behind goal` : "All on track" },
    { key: "long_term", icon: CheckmarkOutline, label: "On long-term CPAP", value: longTerm.length, note: `${compliant.length} meeting the goal` },
    { key: "attention", icon: WarningAlt, label: "Below usage goal", value: notCompliant.length, note: "Under 4h on 70% of the last 30 nights" },
  ];

  // Same table pattern as the patient list: Carbon size lg, 14 px cell text, one line per cell,
  // and a "Needs attention" column of grey tags.
  const tag = (text) => <StatusLabel text={text} />;
  // Each table shows its most urgent patients only; "See all" opens the Patients list with that filter.
  const LIMIT = 5;
  const table = ({ title, description, headers, rows, empty, cells, filter }) => (
    <TableContainer
      title={title}
      description={
        <>
          {description && <span>{description}. </span>}
          {rows.length > LIMIT
            ? `Showing the ${LIMIT} most urgent of ${rows.length}.`
            : `${rows.length} patient${rows.length === 1 ? "" : "s"}.`}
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
          {rows.slice(0, LIMIT).map((p) => (
            <TableRow key={p.id} className="at-row-link" onClick={() => go(`/v2/patients/${p.id}`)}>
              {cells(p).map((c, i) => <TableCell key={headers[i]}>{c}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length > LIMIT && (
        <div className="at-table-more">
          <Link href={`/v2/patients?status=${filter}`} onClick={(e) => { e.preventDefault(); go(`/v2/patients?status=${filter}`); }} renderIcon={ArrowRight}>
            See all {rows.length}
          </Link>
        </div>
      )}
    </TableContainer>
  );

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
            <h1 className="at-page-title">Good morning, {user.name}</h1>
            <p className="at-body">{clinic.name} · {patients.length} patients</p>
          </div>
          <p className="at-helper">Device data updated {timeAgo(lastSync)}</p>
        </div>
      </Column>

      {bannerOpen && unread > 0 ? (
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

      {/* 1. Counts: five tiles in one row, in journey order */}
      <Column sm={4} md={8} lg={16}>
      <div className="at-tiles">
      {tiles.map((t) => (
          <ClickableTile
            key={t.key}
            href={`/v2/patients?status=${t.key}`}
            onClick={(e) => { e.preventDefault(); go(`/v2/patients?status=${t.key}`); }}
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

      {/* 2. One column, most urgent first: below the usage goal, on trial, waiting for a sleep test */}
      <Column sm={4} md={8} lg={16} className="at-section">
        {table({
          title: "Below the usage goal",
          description: "Under 4 hours on 70% of the last 30 nights, measured by the CPAP machine",
          headers: ["Patient", "Needs attention", "Nights 4h+", "AHI", "Reason", "Clinical or operational"],
          rows: notCompliant,
          filter: "attention",
          empty: "Everyone on long-term CPAP is meeting the goal.",
          cells: (p) => [
            name(p),
            tag(p.status === "dropped_off" ? "Stopped using CPAP" : "Below usage goal"),
            `${p.therapy.compliancePct}%`,
            num(p.therapy.avgAhi),
            p.followUp?.cause ?? "—",
            reasonOf(p)?.kind ?? "—",
          ],
        })}
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section">
        {table({
          title: "Waiting to start CPAP",
          description: "Sleep test done, moderate or severe sleep apnoea. Severe first",
          headers: ["Patient", "Needs attention", "Sleep apnoea", "Sleep test", "Mask fitting"],
          rows: toStart,
          filter: "awaiting_trial",
          empty: "No one is waiting to start CPAP.",
          cells: (p) => [
            name(p),
            p.trialBooking.booked ? "—" : tag("CPAP trial not booked"),
            `${p.diagnosis.severity}, AHI ${num(p.diagnosis.ahi)}`,
            `${daysSince(p.diagnosis.date)} days ago`,
            p.trialBooking.booked ? formatShortDate(p.trialBooking.date) : "Not booked",
          ],
        })}
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section">
        {table({
          title: "On CPAP trial",
          description: "Behind goal first",
          headers: ["Patient", "Needs attention", "Trial day", "Nights 4h+", "Reason"],
          rows: trials,
          filter: "trial",
          empty: "No trials running.",
          cells: (p) => [
            name(p),
            isBehind(p) ? tag("Behind goal") : "—",
            `${p.trialDay} of 30`,
            `${p.therapy.compliancePct}%`,
            p.followUp?.cause ?? "—",
          ],
        })}
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section">
        {table({
          title: "Waiting for sleep test",
          description: "Not booked first",
          headers: ["Patient", "Referred", "Sleep test"],
          rows: waiting,
          filter: "awaiting_study",
          empty: "No one is waiting.",
          cells: (p) => [
            name(p),
            `${daysSince(p.referredOn)} days ago`,
            p.studyBooking.booked ? `${p.studyBooking.type}, ${formatShortDate(p.studyBooking.date)}` : tag("Not booked"),
          ],
        })}
      </Column>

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
