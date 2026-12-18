"use client";

// V1 dashboard, after the earlier screen direction, with doctors' feedback applied:
//   - The alert banner opens the alerts (Dr Riane: a banner you can't click is a dead end).
//   - "Compliance" is spelt out as the usage goal: 4h or more on 70% of nights (Dr Riane).
//   - Patients who need attention come first, with the reason and whether it's clinical or operational
//     (Dr Kugan: manage by exception; Dr Riane: dropout reasons).
//   - Bar charts, not lines (Dr Shaun).
// Carbon only: Grid/Column, Tile, Toggletip, ContentSwitcher, DataTable parts, Button, Link, Carbon Charts.

import { useMemo, useState } from "react";
import Chart from "@/components/Chart";
import { useRouter } from "next/navigation";
import {
  Column,
  ContentSwitcher,
  Grid,
  Link,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tile,
  Toggletip,
  ToggletipButton,
  ToggletipContent,
  ActionableNotification,
} from "@carbon/react";
import { ArrowRight, Calendar, CheckmarkOutline, Information, Activity, UserMultiple } from "@carbon/icons-react";
import { useV1 } from "@/components/v1/Shell";
import { TODAY, num } from "@/lib/format";
import { USAGE_GOAL, addDays, attentionOf, isoToday, reasonOf, usagePctOn } from "@/lib/v1";
import { BRAND } from "@/lib/status";
import StatusLabel from "@/components/StatusLabel";


const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const RANGES = [
  { id: "week", label: "This week" },
  { id: "3m", label: "Last 3 months" },
  { id: "6m", label: "Last 6 months" },
  { id: "ytd", label: "Year to date" },
];

// The dates each bar is counted on, with its label.
function buckets(range) {
  const d = (iso) => new Date(`${iso}T00:00:00`);
  const short = (iso) => `${d(iso).getDate()} ${MONTHS[d(iso).getMonth()]}`;
  if (range === "week") return [...Array(7)].map((_, i) => addDays(isoToday, i - 6)).map((iso) => ({ iso, label: `${DAYS[d(iso).getDay()]} ${short(iso)}` }));
  if (range === "3m" || range === "6m") {
    const n = range === "3m" ? 13 : 26;
    return [...Array(n)].map((_, i) => addDays(isoToday, (i - n + 1) * 7)).map((iso) => ({ iso, label: short(iso) }));
  }
  return [...Array(TODAY.getMonth() + 1)].map((_, m) => {
    const end = m === TODAY.getMonth() ? isoToday : new Date(Date.UTC(TODAY.getFullYear(), m + 1, 0)).toISOString().slice(0, 10);
    return { iso: end, label: MONTHS[m] };
  });
}

const trialStart = (p) => p.journey?.[3]?.date || null;
const trialEnd = (p) => (p.status === "trial" ? isoToday : trialStart(p) ? addDays(trialStart(p), 29) : null);
const onTrialOn = (p, iso) => !!trialStart(p) && trialStart(p) <= iso && iso <= trialEnd(p);
const longTermOn = (p, iso) => p.status !== "trial" && !!trialStart(p) && trialEnd(p) < iso && (p.status !== "dropped_off" || p.lastSync.slice(0, 10) >= iso);
const meetsGoalOn = (p, iso) => longTermOn(p, iso) && (usagePctOn(p, iso) ?? 0) >= USAGE_GOAL.pct;

function Definition({ children }) {
  return (
    <Toggletip align="bottom" autoAlign>
      <ToggletipButton label="What this means">
        <Information />
      </ToggletipButton>
      <ToggletipContent>
        <p>{children}</p>
      </ToggletipContent>
    </Toggletip>
  );
}

export default function V1Dashboard() {
  const router = useRouter();
  const { patients, unread } = useV1();
  const [bannerOpen, setBannerOpen] = useState(true);
  const [trialRange, setTrialRange] = useState(0);
  const [goalRange, setGoalRange] = useState(0);
  const go = (href) => router.push(href);

  const monthAgo = addDays(isoToday, -30);
  const ltNow = patients.filter((p) => longTermOn(p, isoToday));
  const ltThen = patients.filter((p) => longTermOn(p, monthAgo));
  const pctNow = ltNow.length ? Math.round((ltNow.filter((p) => meetsGoalOn(p, isoToday)).length / ltNow.length) * 100) : 0;
  const pctThen = ltThen.length ? Math.round((ltThen.filter((p) => meetsGoalOn(p, monthAgo)).length / ltThen.length) * 100) : 0;
  const onCpap = patients.filter((p) => p.therapy && p.status !== "dropped_off");
  const avgAhi = onCpap.reduce((s, p) => s + p.therapy.avgAhi, 0) / (onCpap.length || 1);
  const trials = patients.filter((p) => p.status === "trial");
  const newTrials = trials.filter((p) => trialStart(p) >= addDays(isoToday, -6)).length;
  const longTerm = patients.filter((p) => p.status === "compliant" || p.status === "non_compliant");
  const movedOn = longTerm.filter((p) => trialEnd(p) >= monthAgo).length;
  const delta = pctNow - pctThen;

  const tiles = [
    {
      icon: CheckmarkOutline,
      label: "Meeting the usage goal",
      value: `${pctNow}%`,
      note: `${delta === 0 ? "Same as" : `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)}% from`} last month`,
      sub: "4h or more on 70% of nights",
      def: "Patients on long-term CPAP who used it 4 hours or more on at least 70% of the last 30 nights. Measured from device data, not appointments.",
      href: "/v1/patients?stage=Compliance",
    },
    {
      icon: Activity,
      label: "Average AHI on CPAP",
      value: num(avgAhi),
      unit: "events per hour",
      note: avgAhi > 5 ? "Above the goal of 5" : "Within the goal of under 5",
      sub: "All patients using CPAP",
      def: "Residual apnoea-hypopnoea index: breathing events per hour while using CPAP, averaged over the last 30 nights. Under 5 is the goal.",
      href: "/v1/patients",
    },
    {
      icon: Calendar,
      label: "On PAP trial",
      value: trials.length,
      note: `${newTrials} started this week`,
      sub: "30-day trial",
      def: "Patients in their 30-day PAP trial, from mask fitting to the trial review.",
      href: "/v1/patients?stage=PAP%20trial",
    },
    {
      icon: UserMultiple,
      label: "On long-term CPAP",
      value: longTerm.length,
      note: `${movedOn} moved from trial this month`,
      sub: "After the trial review",
      def: "Patients who finished their trial and kept their CPAP machine. Not the same as meeting the usage goal.",
      href: "/v1/patients?stage=Compliance",
    },
  ];

  const attention = patients
    .map((p) => ({ p, flag: attentionOf(p), why: reasonOf(p) }))
    .filter((x) => x.flag && x.flag !== "Sleep test not booked")
    .sort((a, b) => (a.p.therapy?.compliancePct ?? 0) - (b.p.therapy?.compliancePct ?? 0));

  const trialData = useMemo(
    () => buckets(RANGES[trialRange].id).map((b) => ({ group: "Patients on PAP trial", key: b.label, value: patients.filter((p) => onTrialOn(p, b.iso)).length })),
    [patients, trialRange]
  );
  const goalData = useMemo(
    () => buckets(RANGES[goalRange].id).map((b) => ({ group: "Meeting the usage goal", key: b.label, value: patients.filter((p) => meetsGoalOn(p, b.iso)).length })),
    [patients, goalRange]
  );

  const chartOptions = (group) => ({
    height: "320px",
    theme: "white",
    legend: { enabled: false },
    toolbar: { enabled: false },
    color: { scale: { [group]: BRAND } },
    axes: {
      bottom: { mapsTo: "key", scaleType: "labels" },
      left: { mapsTo: "value", title: "Patients", ticks: { formatter: (v) => (Number.isInteger(v) ? String(v) : "") } },
    },
    bars: { maxWidth: 24 },
    grid: { x: { enabled: false } },
  });

  const chartTile = ({ title, sub, def, range, setRange, data, group }) => (
    <Tile>
      <div className="at-v1-tile-head">
        <div className="at-stack-02">
          <div className="at-cluster">
            <h2 className="at-heading">{title}</h2>
            <Definition>{def}</Definition>
          </div>
          <p className="at-helper">{sub}</p>
        </div>
        <ContentSwitcher size="md" selectedIndex={range} onChange={({ index }) => setRange(index)}>
          {RANGES.map((r) => <Switch key={r.id} name={r.id} text={r.label} />)}
        </ContentSwitcher>
      </div>
      <Chart type="bar" data={data} options={chartOptions(group)} />
    </Tile>
  );

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <h1 className="at-page-title">Dashboard</h1>
      </Column>

      {bannerOpen && unread > 0 && (
        <Column sm={4} md={8} lg={16} className="at-section-sm">
          <ActionableNotification
            kind="warning"
            inline
            hasFocus={false}
            title={`${unread} unread alerts need your review`}
            subtitle="Patients below the usage goal, with AHI above 5, or with a high mask leak."
            actionButtonLabel="Review alerts"
            onActionButtonClick={() => go("/v1/alerts")}
            onCloseButtonClick={() => setBannerOpen(false)}
          />
        </Column>
      )}

      {tiles.map((t) => (
        <Column key={t.label} sm={4} md={4} lg={4} className="at-section-sm">
          <Tile className="at-fill">
            <div className="at-stack-05">
              <div className="at-stack-02">
                <div className="at-cluster">
                  <t.icon size={20} className="at-tile-icon" aria-hidden="true" />
                  <p className="at-body">{t.label}</p>
                  <Definition>{t.def}</Definition>
                </div>
                <p>
                  <span className="at-tile-value">{t.value}</span>
                  {t.unit && <span className="at-helper"> {t.unit}</span>}
                </p>
                <p className="at-helper">{t.sub}</p>
              </div>
              <div className="at-stack-03">
                <p className="at-helper">{t.note}</p>
                <Link href={t.href} onClick={(e) => { e.preventDefault(); go(t.href); }} renderIcon={ArrowRight}>See patients</Link>
              </div>
            </div>
          </Tile>
        </Column>
      ))}

      <Column sm={4} md={8} lg={16} className="at-section">
        <TableContainer
          title="Patients who need attention"
          description="Below the usage goal, AHI above 5, stopped using CPAP or behind on their trial."
        >
          <Table size="lg">
            <TableHead>
              <TableRow>
                {["Patient", "Needs attention", "Nights 4h+", "AHI on CPAP", "Reason", "Type", "Next step"].map((h) => <TableHeader key={h}>{h}</TableHeader>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {attention.length === 0 && (
                <TableRow><TableCell colSpan={7}>Everyone is on track.</TableCell></TableRow>
              )}
              {attention.map(({ p, flag, why }) => (
                <TableRow key={p.id} className="at-row-link" onClick={() => go(`/v1/patients/${p.id}?tab=cpap`)}>
                  <TableCell>
                    <Link href={`/v1/patients/${p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); go(`/v1/patients/${p.id}?tab=cpap`); }}>{p.name}</Link>
                  </TableCell>
                  <TableCell><StatusLabel text={flag} /></TableCell>
                  <TableCell>{p.therapy ? `${p.therapy.compliancePct}%` : "—"}</TableCell>
                  <TableCell>{p.therapy ? num(p.therapy.avgAhi) : "—"}</TableCell>
                  <TableCell>{why ? why.reason : "—"}</TableCell>
                  <TableCell>{why ? why.kind : "—"}</TableCell>
                  <TableCell>{why ? why.action : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section">
        {chartTile({
          title: "Patients on PAP trial",
          sub: "Patients per day",
          def: "Counted on the last day of each bar. Patients who stopped during the trial are listed above, with the reason.",
          range: trialRange,
          setRange: setTrialRange,
          data: trialData,
          group: "Patients on PAP trial",
        })}
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section">
        {chartTile({
          title: "Patients meeting the usage goal",
          sub: "Patients on long-term CPAP using it 4h or more on 70% of the last 30 nights",
          def: "Counted on the last day of each bar, from device data. Missed appointments don't count here.",
          range: goalRange,
          setRange: setGoalRange,
          data: goalData,
          group: "Meeting the usage goal",
        })}
      </Column>
    </Grid>
  );
}
