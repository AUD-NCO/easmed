"use client";

// Doctor dashboard. Every number leads to patients a doctor can act on.
// Rates and trends (e.g. compliance %) belong to clinic or hospital level views, not here.
//   1. Where are my patients?          → counts in journey order
//   2. Who isn't using CPAP enough?    → not compliant, and why
//   3. What's happening to the rest?   → waiting for a sleep test, on a CPAP trial
//
// Carbon only: Grid/Column for layout, ClickableTile, Table (size lg), Tag (lg), Link.
// The few at-* classes come from app/carbon.scss and use Carbon type and spacing tokens.

import { useRouter } from "next/navigation";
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
  Tag,
} from "@carbon/react";
import { ArrowRight } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatShortDate, timeAgo } from "@/lib/format";

const daysSince = (d) => Math.round((TODAY - new Date(d)) / 864e5);
const isLongTerm = (p) => ["compliant", "non_compliant", "dropped_off"].includes(p.status);
const isBehind = (p) => p.status === "trial" && !!p.followUp;

export default function DashboardView({ patients: all }) {
  const router = useRouter();
  const { user, clinic } = useAppSession();
  const patients = all.filter((p) => p.clinicId === clinic.id);
  const go = (href) => router.push(href);

  const longTerm = patients.filter(isLongTerm);
  const compliant = longTerm.filter((p) => p.status === "compliant");
  const notCompliant = longTerm
    .filter((p) => p.status !== "compliant")
    .sort((a, b) => (a.therapy?.compliancePct ?? 0) - (b.therapy?.compliancePct ?? 0));
  const trials = patients
    .filter((p) => p.status === "trial")
    .sort((a, b) => isBehind(b) - isBehind(a) || b.trialDay - a.trialDay);
  const waiting = patients
    .filter((p) => p.status === "awaiting_study")
    .sort((a, b) => a.studyBooking.booked - b.studyBooking.booked || daysSince(b.referredOn) - daysSince(a.referredOn));

  const notBooked = waiting.filter((p) => !p.studyBooking.booked).length;
  const behind = trials.filter(isBehind).length;
  const lastSync = patients.map((p) => p.lastSync).filter(Boolean).sort().pop();

  // Journey order: sleep test → trial → long-term, then the ones who need a doctor's eye.
  const tiles = [
    { key: "awaiting_study", label: "Waiting for sleep test", value: waiting.length, note: notBooked ? `${notBooked} not booked yet` : "All booked" },
    { key: "trial", label: "On CPAP trial", value: trials.length, note: behind ? `${behind} behind goal` : "All on track" },
    { key: "long_term", label: "On long-term CPAP", value: longTerm.length, note: `${compliant.length} meeting the goal` },
    { key: "attention", label: "Not compliant", value: notCompliant.length, note: "Below goal in the last 30 days" },
  ];

  // Same table pattern as the patient list: Carbon size lg, 14 px cell text, one line per cell,
  // and a "Needs attention" column of grey tags.
  const tag = (text) => (text ? <Tag type="gray">{text}</Tag> : null);
  const table = ({ title, description, headers, rows, empty, cells }) => (
    <TableContainer title={title} description={description}>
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
          {rows.map((p) => (
            <TableRow key={p.id} className="at-row-link" onClick={() => go(`/patients/${p.id}`)}>
              {cells(p).map((c, i) => <TableCell key={headers[i]}>{c}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const name = (p) => (
    <Link href={`/patients/${p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); go(`/patients/${p.id}`); }}>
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

      {/* 1. Counts */}
      {tiles.map((t) => (
        <Column key={t.key} sm={4} md={4} lg={4}>
          <ClickableTile
            href={`/patients?status=${t.key}`}
            onClick={(e) => { e.preventDefault(); go(`/patients?status=${t.key}`); }}
            renderIcon={ArrowRight}
            className="at-fill"
          >
            <div className="at-stack-02">
              <p className="at-body">{t.label}</p>
              <p className="at-tile-value">{t.value}</p>
              <p className="at-helper">{t.note}</p>
            </div>
          </ClickableTile>
        </Column>
      ))}

      {/* 2. Not compliant */}
      <Column sm={4} md={8} lg={10} className="at-section">
        {table({
          title: "Not compliant",
          description: "Below 4 hours on 70% of nights in the last 30 days",
          headers: ["Patient", "Needs attention", "Nights 4h+", "Why"],
          rows: notCompliant,
          empty: "Everyone on long-term CPAP is meeting the goal.",
          cells: (p) => [
            name(p),
            tag(p.status === "dropped_off" ? "Stopped using CPAP" : "Not compliant"),
            `${p.therapy.compliancePct}%`,
            p.followUp?.cause ?? "—",
          ],
        })}
      </Column>

      {/* 3. The rest of the journey */}
      <Column sm={4} md={8} lg={6} className="at-section">
        {table({
          title: "Waiting for sleep test",
          headers: ["Patient", "Referred", "Sleep test"],
          rows: waiting,
          empty: "No one is waiting.",
          cells: (p) => [
            name(p),
            `${daysSince(p.referredOn)} days ago`,
            p.studyBooking.booked ? `${p.studyBooking.type}, ${formatShortDate(p.studyBooking.date)}` : tag("Not booked"),
          ],
        })}

        <div className="at-section">
          {table({
            title: "On CPAP trial",
            headers: ["Patient", "Trial day", "Nights 4h+"],
            rows: trials,
            empty: "No trials running.",
            cells: (p) => [
              name(p),
              `${p.trialDay} of 30`,
              `${p.therapy.compliancePct}%`,
            ],
          })}
        </div>
      </Column>
    </Grid>
  );
}
