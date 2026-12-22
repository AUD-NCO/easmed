"use client";

// Patient page, built for a doctor reviewing therapy and writing a note in one sitting.
//   Header: who the patient is, whether they need attention, Share (behaviour to be decided).
//   Journey: the steps across the page, through what happened after the trial review: bought the
//            machine (the CPAP adoption date), or returned the trial unit and what's next (22 Dec review).
//   Left (tabs): Therapy first, then Sleep test, Reports, Profile. Only the tabs that have something
//            in them: a patient waiting for a sleep test has no CPAP data to show yet (Pam, 22 Dec review).
//   Right: notes beside the data: the note box at the top, then the history newest first, with search and
//          a filter by who wrote them. The panel stays in view while the data scrolls.
//
// Doctor feedback applied (Dec 2026):
//   Therapy    - Device settings first, label beside value (Dr Shaun, Dr Lee). Numbers in triage order:
//                usage, then AHI and central AHI, then pressure (P95 against the set range) and leak
//                (Dr Shaun, Dr Riane, Dr Lee). AHI and pressure charts with benchmark lines, or the
//                same nights as a table (Dr Lee).
//   Sleep test - Read in order: is the study valid, breathing events, then oxygen, heart rate and stages
//                (Dr Shaun), with central and REM AHI, hypoxic burden, hypnogram and heart rate
//                (Dr Riane, Dr Kugan).
//   Notes      - Plain text, no tagging (Dr Shaun). Says who can read them (Dr Kugan). Opened from a
//                "New note" alert, the page scrolls to that note and marks it.
//   At a glance - One line under the name: diagnosis, time on CPAP, last 30 nights, what's next
//                (Dr Kugan: the patient in one look before the detail), in one card with the journey.
//   Type (22 Dec): section titles 20 bold, key numbers 20 regular, sub-headings 16 bold, text 16,
//                labels 14 grey. Sections inside a panel are divided by a thin rule.
//
// Carbon only: Grid/Column, Breadcrumb, Tabs (line), Layer, Tile, TextArea, FileUploaderButton,
// DismissibleTag, Button, Dropdown, DatePicker, ProgressIndicator, Link,
// and Carbon Charts via components/Chart.js (redrawn only when their data changes).
// The at-* classes come from app/carbon.scss (Carbon type and spacing tokens).

import { useEffect, useMemo, useState } from "react";
import Chart from "@/components/Chart";
import NextLink from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  ContentSwitcher,
  Dropdown,
  DatePicker,
  DatePickerInput,
  DismissibleTag,
  FileUploaderButton,
  Grid,
  Layer,
  preview_Layout as Layout,
  Link,
  ProgressIndicator,
  ProgressStep,
  Search,
  StructuredListBody,
  StructuredListCell,
  StructuredListRow,
  StructuredListWrapper,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  TextArea,
  Tile,
} from "@carbon/react";
import { Activity, Document, Download, EventSchedule, Share } from "@carbon/icons-react";
import EmptyState from "@/components/EmptyState";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatDate, formatShortDate, hrs, num, timeAgo } from "@/lib/format";
import { dueItems, flagOf, isOverdue } from "@/lib/patient";
import { STAGE_NAMES, USAGE_GOAL, ahiSeverity, nightsOf, pressureRange, sleepStudyOf } from "@/lib/clinical";
import { profileOf } from "@/lib/profile";
import { BRAND, LINE_GOAL, LINE_SET } from "@/lib/status";
import StatusLabel from "@/components/StatusLabel";


const TABS = [
  { id: "therapy", label: "Therapy", has: (p) => !!p.therapy },
  { id: "sleep", label: "Sleep test", has: (p) => !!p.diagnosis },
  { id: "reports", label: "Reports", has: (p) => p.reports.length > 0 },
  { id: "profile", label: "Profile", has: () => true },
];
const DAY = 864e5;
const addDays = (iso, n) => new Date(new Date(iso).getTime() + n * DAY).toISOString().slice(0, 10);

export default function PatientView({ patient: p, initialTab, focusNote }) {
  const { user } = useAppSession();
  const tabs = TABS.filter((t) => t.has(p));
  const [tab, setTab] = useState(Math.max(0, tabs.findIndex((t) => t.id === initialTab)));
  const [notes, setNotes] = useState(p.notes);
  const flag = flagOf(p);
  const reports = [...p.reports].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Grid>
      {/* Header: who, whether they need attention, where they are in the journey */}
      <Column sm={4} md={8} lg={16}>
        <div className="at-stack-05">
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem>
              <NextLink href="/v2/patients">Patients</NextLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>{p.name}</BreadcrumbItem>
          </Breadcrumb>
          <div className="at-stack-03">
            <div className="at-row">
              <div className="at-cluster">
                <h1 className="at-page-title">{p.name}</h1>
                {flag && <StatusLabel text={flag} />}
              </div>
              <Button kind="tertiary" size="md" renderIcon={Share}>Share</Button>
            </div>
            <p className="at-body">
              {p.sex === "M" ? "Male" : "Female"}, {p.age} · ID {p.id} · Referred by {p.referringDoctor} on {formatDate(p.referredOn)}
            </p>
          </div>
        </div>
      </Column>
      {/* Summary: the patient in one look, then where they are in the journey */}
      <Column sm={4} md={8} lg={16} className="at-section-sm">
        <Tile>
          <div className="at-summary">
            <Glance p={p} />
            <div className="at-summary-journey">
              <Journey p={p} />
            </div>
          </div>
        </Tile>
      </Column>

      {/* Left: the data the doctor reviews. Therapy first. */}
      <Column sm={4} md={8} lg={10} className="at-section-sm at-data-col">
        <div className="at-data-panel">
        <Tabs selectedIndex={tab} onChange={({ selectedIndex }) => setTab(selectedIndex)}>
          {/* The tabs anchor the page: Carbon's large layout size (48px) and 16px labels */}
          <Layout size="lg">
            <TabList aria-label="Patient data" className="at-tabs-full at-tabs-lg">
              {tabs.map((t) => <Tab key={t.id}>{t.label}</Tab>)}
            </TabList>
          </Layout>
          <TabPanels>
            {tabs.map((t) => (
              <TabPanel key={t.id}>
                <Layer>
                  {t.id === "therapy" && <Therapy p={p} />}
                  {t.id === "sleep" && <SleepTest p={p} />}
                  {t.id === "reports" && <ReportList reports={reports} />}
                  {t.id === "profile" && <Profile p={p} />}
                </Layer>
              </TabPanel>
            ))}
          </TabPanels>
        </Tabs>
        </div>
        {tabs.length < TABS.length && (
          <p className="at-helper at-section-sm">{laterTabs(p)}</p>
        )}
      </Column>

      {/* Right: notes beside the data, exactly as tall as the data panel; history scrolls inside, note box at the bottom. */}
      <Column sm={4} md={8} lg={6} className="at-section-sm at-notes-col">
        <Tile className="at-notes-panel">
          <Notes notes={notes} user={user} focusNote={focusNote} onAdd={(n) => setNotes((x) => [...x, n])} />
        </Tile>
      </Column>
    </Grid>
  );
}

// Says which tabs will appear, and when, so a missing tab doesn't read as missing data.
function laterTabs(p) {
  if (p.status === "awaiting_study") return "Sleep test, Therapy and Reports appear here once the sleep test is done.";
  if (p.status === "awaiting_trial") return "Therapy appears here once the CPAP trial starts.";
  return "Reports appear here once there are any.";
}

/* ---------- Notes: note box first, then the history, newest first ---------- */

// Who wrote a note, for the filter: the clinic (doctors and nurses), The Air Station, or a sleep specialist.
const NOTE_GROUPS = [
  { id: "all", label: "Everyone" },
  { id: "Clinic", label: "Doctors" },
  { id: "The Air Station", label: "The Air Station" },
  { id: "Sleep specialist", label: "Sleep specialists" },
];
const whoLine = (n) => (n.org === "Clinic" ? n.role : n.org);

function Notes({ notes, user, focusNote, onAdd }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [group, setGroup] = useState(NOTE_GROUPS[0]);
  const [q, setQ] = useState("");

  function post(e) {
    e?.preventDefault();
    if (!text.trim()) return;
    onAdd({
      id: `local-${Date.now()}`,
      author: user.name,
      org: user.persona === "internal" ? "The Air Station" : "Clinic",
      role: user.persona === "internal" ? "Clinical support" : user.role,
      date: new Date().toISOString(),
      body: text.trim(),
      attachment: file ? file.name : null,
    });
    setText("");
    setFile(null);
    setGroup(NOTE_GROUPS[0]);
  }

  // Opened from a "New note" alert: bring that note into view.
  useEffect(() => {
    if (!focusNote) return;
    document.getElementById(`note-${focusNote}`)?.scrollIntoView({ block: "center" });
  }, [focusNote]);

  // Newest first, right under the note box.
  const sorted = [...notes].sort((a, b) => b.date.localeCompare(a.date));
  const count = (id) => (id === "all" ? notes.length : notes.filter((n) => n.org === id).length);
  const needle = q.trim().toLowerCase();
  const shown = (group.id === "all" ? sorted : sorted.filter((n) => n.org === group.id)).filter(
    (n) => !needle || [n.body, n.author, n.role, n.attachment].some((x) => (x || "").toLowerCase().includes(needle))
  );

  return (
    <div className="at-notes">
      <h2 className="at-section-title">Notes</h2>

      {/* Three zones: write (closed off by a divider), find, read. */}
      <Layer>
        <form className="at-notes-compose" onSubmit={post}>
          <TextArea
            id="note"
            labelText="Add a note"
            hideLabel
            placeholder="Write a note. Only your clinic and The Air Station's clinical team can read it."
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) post(e); }}
          />
          <div className="at-row">
            {file ? (
              <DismissibleTag type="gray" text={file.name} title="Remove attachment" onClose={() => setFile(null)} />
            ) : (
              <FileUploaderButton
                labelText="Attach PDF"
                accept={[".pdf"]}
                buttonKind="tertiary"
                size="md"
                disableLabelChanges
                multiple={false}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            )}
            <Button type="submit" size="md" disabled={!text.trim()}>Post note</Button>
          </div>
        </form>
      </Layer>

      {/* Search and filter as two matching fields on one left edge. */}
      <Layer>
        <div className="at-notes-tools">
          <Search id="note-search" size="md" labelText="Search notes" placeholder="Search notes" value={q} onChange={(e) => setQ(e.target.value)} />
          <Dropdown
            id="note-filter"
            size="md"
            titleText="Show notes from"
            hideLabel
            label="Show notes from"
            items={NOTE_GROUPS}
            itemToString={(g) => (g ? `${g.label} (${count(g.id)})` : "")}
            selectedItem={group}
            onChange={({ selectedItem }) => setGroup(selectedItem)}
          />
        </div>
      </Layer>

      <div className="at-notes-list">
        {shown.length === 0 ? (
          <p className="at-body">{notes.length === 0 ? "No notes yet." : needle ? `No notes with “${q.trim()}”.` : `No notes from ${group.label.toLowerCase().replace("the air station", "The Air Station")}.`}</p>
        ) : (
          // Posted notes read as a log, not as fields: no fill, author first, a divider between notes.
          <ol className="at-note-list" aria-label="Notes, newest first">
            {shown.map((n) => (
              <li key={n.id} id={`note-${n.id}`} className={n.id === focusNote ? "at-note at-note--focus" : "at-note"}>
                <p className="at-note-meta">
                  <span className="at-note-author">{n.author}</span>
                  <span className="at-helper">{whoLine(n)} · {formatDate(n.date)}</span>
                </p>
                <p className="at-body">{n.body}</p>
                {n.attachment && (
                  <div>
                    <Link href="#" renderIcon={Document} onClick={(e) => e.preventDefault()}>{n.attachment}</Link>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

/* ---------- Therapy: trial vs compliance period, any date range ---------- */

// Dates are calendar days ("2026-11-30"). Read and write them in local time, so pickers and charts
// never shift a day across time zones.
const toLocal = (iso) => (iso ? new Date(`${iso}T00:00:00`) : null);
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function Therapy({ p }) {
  const nightsAll = useMemo(() => nightsOf(p), [p]);
  const [view, setView] = useState(0);
  const first = nightsAll.length ? nightsAll[0].date : null;
  const last = nightsAll.length ? nightsAll[nightsAll.length - 1].date : null;
  const trialStart = p.journey[3].date;
  const trialEnd = trialStart ? addDays(trialStart, 29) : null;
  const hasCompliance = p.status !== "trial" && last && trialEnd && last > trialEnd;
  const clamp = (from) => (first && from < first ? first : from);

  // Presets from the clinical rules: a week for check-ins, 30 nights for the compliance rule,
  // 90 days for the window the goal is usually met in, plus the two periods from the kickoff.
  const options = [
    last && { id: "last7", label: "Last 7 days", from: clamp(addDays(last, -6)), to: last },
    last && { id: "last30", label: "Last 30 days", from: clamp(addDays(last, -29)), to: last },
    last && { id: "last90", label: "Last 90 days", from: clamp(addDays(last, -89)), to: last },
    trialStart && { id: "trial", label: "Trial period", from: trialStart, to: p.status === "trial" ? last : trialEnd },
    hasCompliance && { id: "compliance", label: "Compliance period", from: addDays(trialEnd, 1), to: last },
    { id: "custom", label: "Custom range" },
  ].filter(Boolean);

  // Keep the chosen period's id, not the object: the options are rebuilt on every render, and the
  // dropdown only shows (and keeps) the selection when it gets an item from the current list.
  const [optionId, setOptionId] = useState((options.find((o) => o.id === "last30") ?? options[0]).id);
  const option = options.find((o) => o.id === optionId) ?? options[0];
  const [range, setRange] = useState([option.from, option.to]);
  const setOption = (o) => setOptionId(o.id);

  const nights = useMemo(
    () => nightsAll.filter((n) => (!range[0] || n.date >= range[0]) && (!range[1] || n.date <= range[1])),
    [nightsAll, range]
  );

  if (!p.therapy) {
    return (
      <EmptyState icon={Activity} title="No therapy data yet" />
    );
  }

  const used = nights.filter((n) => n.hours > 0);
  const over4 = nights.filter((n) => n.hours >= USAGE_GOAL.hours).length;
  const pct = nights.length ? Math.round((over4 / nights.length) * 100) : null;
  const avg = (arr, k) => (arr.length ? arr.reduce((s, x) => s + (x[k] || 0), 0) / arr.length : null);
  const p95 = (arr, k) => {
    const v = arr.map((x) => x[k]).filter((x) => x != null).sort((a, b) => a - b);
    return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.95))] : null;
  };
  const { min, max } = pressureRange(p);
  const d = p.device ?? p.returnedUnit; // trial ended: the unit that was returned
  const leakLimit = d.brand === "ResMed" ? 24 : 40;

  const bar = (title, group, key, left) => (
    <Chart type="bar"
      data={nights.map((n) => ({ group, date: toLocal(n.date), value: n[key] ?? 0 }))}
      options={{
        title,
        height: "280px",
        theme: "white",
        legend: { enabled: false },
        toolbar: { enabled: false },
        bars: { maxWidth: 12 },
        grid: { x: { enabled: false } },
        color: { scale: { [group]: BRAND } },
        axes: { bottom: { mapsTo: "date", scaleType: "time" }, left: { mapsTo: "value", ...left } },
      }}
    />
  );

  return (
    <div className="at-panel-sections">
      {/* Device settings first, label beside value */}
      <section className="at-stack-05">
        <h2 className="at-section-title">Device settings</h2>
        <StructuredListWrapper isCondensed aria-label="Device settings">
          <StructuredListBody>
            {[
              ["CPAP machine", `${d.brand} ${d.model}${p.returnedUnit ? `, trial unit returned ${formatShortDate(p.returnedUnit.returnedOn)}` : ""}`, "Mode", d.brand === "ResMed" ? "AutoSet (APAP)" : "autoCPAP (APAP)"],
              ["Mask", `${p.mask.model}, ${p.mask.type.toLowerCase()}, size ${p.mask.size}`, "Pressure range (set)", `${min}–${max} cmH2O`],
            ].map(([a, av, b, bv]) => (
              <StructuredListRow key={a}>
                <StructuredListCell className="at-helper">{a}</StructuredListCell>
                <StructuredListCell>{av}</StructuredListCell>
                <StructuredListCell className="at-helper">{b}</StructuredListCell>
                <StructuredListCell>{bv}</StructuredListCell>
              </StructuredListRow>
            ))}
          </StructuredListBody>
        </StructuredListWrapper>
      </section>

      <section className="at-stack-06 at-after-list">
        <div className="at-stack-02">
          <h2 className="at-section-title">Usage and breathing</h2>
          <p className="at-helper">{formatDate(range[0])} – {formatDate(range[1])} · {nights.length} night{nights.length === 1 ? "" : "s"}</p>
        </div>
        <div className="at-inline">
          <div className="at-field">
            <Dropdown
              id="period"
              titleText="Period"
              label="Period"
              size="lg"
              items={options}
              itemToString={(o) => o?.label ?? ""}
              selectedItem={option}
              onChange={({ selectedItem: o }) => {
                setOption(o);
                if (o.id !== "custom") setRange([o.from, o.to]);
              }}
            />
          </div>
          {option.id === "custom" ? (
            <DatePicker
              datePickerType="range"
              dateFormat="j M Y"
              minDate={toLocal(first)}
              maxDate={toLocal(last)}
              value={range.map(toLocal)}
              onChange={(dates) => {
                if (dates.length !== 2) return;
                const next = dates.map(toIso);
                if (next[0] === range[0] && next[1] === range[1]) return;
                setRange(next);
                setOption(options.find((o) => o.id === "custom"));
              }}
            >
              <DatePickerInput id="from" labelText="From" placeholder="1 Dec 2026" size="lg" />
              <DatePickerInput id="to" labelText="To" placeholder="31 Dec 2026" size="lg" />
            </DatePicker>
          ) : null}
        </div>

        {/* Triage order: is it used, is it working, if not why (pressure, leak) */}
        <KeyValues
          metric
          rows={[
            ["Nights with 4h or more", pct == null ? "—" : `${pct}%`, `${over4} of ${nights.length} nights, goal ${USAGE_GOAL.pct}%`],
            ["Average use", hrs(avg(nights, "hours"))],
            ["AHI on CPAP", num(avg(used, "ahi")), p.diagnosis ? `${ahiSeverity(avg(used, "ahi"))} · ${p.diagnosis.ahi} before CPAP` : ahiSeverity(avg(used, "ahi"))],
            ["Central AHI", num(avg(used, "cahi")), "central events per hour"],
            ["Pressure (P95)", `${num(p95(used, "p95"))} cmH2O`, `Set range ${min}–${max} cmH2O`],
            ["Mask leak (P95)", `${num(p95(used, "leak"))} L/min`, `Limit ${leakLimit} L/min`],
          ]}
        />
      </section>

      <section className="at-stack-06">
        <div className="at-row">
          <h2 className="at-section-title">Night by night</h2>
          <ContentSwitcher size="md" selectedIndex={view} onChange={({ index }) => setView(index)} className="at-field">
            <Switch name="charts" text="Charts" />
            <Switch name="table" text="Table" />
          </ContentSwitcher>
        </div>
        {view === 0 ? (
          <div className="at-stack-07">
            {bar("Hours of use per night", "Hours used", "hours", { title: "Hours", thresholds: [{ value: 4, label: "4-hour goal", fillColor: LINE_GOAL }] })}
            {bar("AHI per night", "AHI", "ahi", { title: "Events per hour", thresholds: [{ value: 5, label: "Goal: under 5", fillColor: LINE_GOAL }] })}
            {bar("Pressure per night, 95th percentile", "Pressure P95", "p95", {
              title: "cmH2O",
              domain: [0, max + 2],
              thresholds: [
                { value: min, label: `Set minimum ${min}`, fillColor: LINE_SET },
                { value: max, label: `Set maximum ${max}`, fillColor: LINE_SET },
              ],
            })}
          </div>
        ) : (
          <TableContainer>
            <Table size="md">
              <TableHead>
                <TableRow>
                  {["Night", "Use", "AHI", "Central AHI", "Pressure P95 (cmH2O)", "Leak (L/min)"].map((h) => <TableHeader key={h}>{h}</TableHeader>)}
                </TableRow>
              </TableHead>
              <TableBody>
                {[...nights].reverse().map((n) => (
                  <TableRow key={n.date}>
                    <TableCell>{formatDate(n.date)}</TableCell>
                    <TableCell>{n.hours > 0 ? hrs(n.hours) : "Not used"}</TableCell>
                    <TableCell>{num(n.ahi)}</TableCell>
                    <TableCell>{num(n.cahi)}</TableCell>
                    <TableCell>{num(n.p95)}</TableCell>
                    <TableCell>{num(n.leak)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <p className="at-helper">Data from {d.cloud}, updated {timeAgo(p.lastSync)}.</p>
      </section>
    </div>
  );
}

/* ---------- Sleep test: the baseline ---------- */

function SleepTest({ p }) {
  const s = useMemo(() => sleepStudyOf(p), [p]);
  if (!s) {
    const b = p.studyBooking;
    return b?.booked ? (
      <EmptyState icon={EventSchedule} title={`Sleep test booked for ${formatDate(b.date)}`} />
    ) : (
      <EmptyState icon={EventSchedule} title="No sleep test yet" />
    );
  }
  const report = p.reports.find((r) => r.kind === "Sleep study");
  const valid = s.efficiency >= 70 && s.tst >= 4;
  const line = (title, group, left) => ({
    title,
    height: "220px",
    theme: "white",
    curve: group === "Sleep stage" ? "curveStepAfter" : "curveMonotoneX",
    points: { enabled: false },
    legend: { enabled: false },
    toolbar: { enabled: false },
    color: { scale: { [group]: BRAND } },
    axes: { bottom: { mapsTo: "date", scaleType: "time" }, left },
  });
  return (
    <div className="at-panel-sections">
      <div className="at-stack-02">
        <div className="at-cluster">
          <h2 className="at-section-title">{s.severity} obstructive sleep apnoea</h2>
          <StatusLabel text={valid ? "Valid study" : "Check study validity"} />
        </div>
        <p className="at-helper">{s.type} · {formatDate(s.date)} · {s.start} to {s.end}</p>
      </div>

      <section className="at-stack-05">
        <h3 className="at-heading">1. Is the study valid?</h3>
        <KeyValues
          metric
          rows={[
            ["Study time", hrs(s.studyHrs), `${s.start} to ${s.end}`],
            ["Total sleep time", hrs(s.tst)],
            ["Sleep efficiency", `${s.efficiency}%`, "sleep time ÷ study time"],
            ["Time to fall asleep", `${s.latencyMin} min`],
          ]}
        />
      </section>

      <section className="at-stack-05">
        <h3 className="at-heading">2. Breathing events</h3>
        <KeyValues
          metric
          rows={[
            ["AHI", num(s.ahi), `events per hour · ${ahiSeverity(s.ahi)}`],
            ["RDI", num(s.rdi), "events per hour"],
            ["ODI", num(s.odi), "drops in oxygen per hour"],
            ["Central AHI", num(s.cahi), "central events per hour"],
            ["REM AHI", num(s.remAhi), "events per hour in REM sleep"],
          ]}
        />
      </section>

      <section className="at-stack-05">
        <h3 className="at-heading">3. Oxygen, heart rate and sleep stages</h3>
        <KeyValues
          metric
          rows={[
            ["Lowest oxygen level", `${s.spo2Lowest}%`, `mean ${s.spo2Mean}%`],
            ["Time below 90%", `${s.t90}%`, "of sleep time"],
            ["Hypoxic burden", num(s.hypoxicBurden), "%·min per hour"],
            ["Heart rate", `${s.pulseMean} bpm`, `${s.pulseMin} to ${s.pulseMax} bpm`],
            ["Sleep stages", `REM ${s.stages.rem}%`, `light ${s.stages.light}%, deep ${s.stages.deep}%`],
          ]}
        />
      </section>

      <section className="at-stack-05">
        <Chart type="line"
          data={s.hypnogram}
          options={line("Hypnogram", "Sleep stage", {
            mapsTo: "value",
            title: "Stage",
            domain: [1, 4],
            ticks: { values: [1, 2, 3, 4], formatter: (v) => STAGE_NAMES[v] ?? "" },
          })}
        />
        <Chart type="line" data={s.heartRate} options={line("Heart rate", "Heart rate", { mapsTo: "value", title: "Beats per minute" })} />
      </section>

      {report && <ReportList reports={[report]} />}
    </div>
  );
}

/* ---------- Profile: everything else ---------- */

function Profile({ p }) {
  const { caregiver, history } = profileOf(p);
  return (
    <div className="at-panel-sections">
      <section className="at-stack-05">
        <h2 className="at-section-title">Contact</h2>
        <KeyValues rows={[["Date of birth", formatDate(p.dob)], ["Phone", p.phone], ["Email", p.email]]} />
      </section>
      <section className="at-stack-05">
        <h2 className="at-section-title">Caregiver</h2>
        {caregiver ? (
          <KeyValues rows={[["Name", caregiver.name], ["Relationship", caregiver.relation], ["Phone", caregiver.phone]]} />
        ) : (
          <p className="at-body">No caregiver on record.</p>
        )}
      </section>
      <section className="at-stack-05">
        <h2 className="at-section-title">Medical history</h2>
        <p className="at-body">{history}</p>
      </section>
      <section className="at-stack-05">
        <h2 className="at-section-title">Referral</h2>
        <KeyValues rows={[["Referred by", p.referringDoctor], ["Referred on", formatDate(p.referredOn)]]} />
      </section>
      <section className="at-stack-05">
        <h2 className="at-section-title">Equipment</h2>
        {p.device ? (
          <KeyValues
            rows={[
              ["CPAP machine", `${p.device.brand} ${p.device.model}`],
              ownershipRow(p.device),
              ["Serial number", p.device.serial],
              ...(p.device.trialSerial ? [["Trial unit serial number", p.device.trialSerial, "returned when the machine was bought"]] : []),
              ["Mask", `${p.mask.model}, ${p.mask.type.toLowerCase()}, size ${p.mask.size}`],
              ["Pressure range", p.therapy?.pressureRange ?? "—"],
              ["Next mask change", p.maskChangeDue ? formatDate(p.maskChangeDue) : "—"],
              ["Next machine service", p.serviceDue ? formatDate(p.serviceDue) : "—"],
            ]}
          />
        ) : p.returnedUnit ? (
          <KeyValues
            rows={[
              ["CPAP machine", "None", "trial unit returned"],
              ["Trial unit", `${p.returnedUnit.brand} ${p.returnedUnit.model}`, `returned ${formatDate(p.returnedUnit.returnedOn)}`],
              ["Trial unit serial number", p.returnedUnit.serial],
              ["Mask", `${p.mask.model}, ${p.mask.type.toLowerCase()}, size ${p.mask.size}`],
            ]}
          />
        ) : (
          <p className="at-body">Set up after the sleep test and mask fitting.</p>
        )}
      </section>
    </div>
  );
}

// Trial unit (The Air Station's, on loan) or the patient's own machine (Andrew, 22 Dec review).
const ownershipRow = (d) =>
  d.ownership === "Own machine"
    ? ["Machine is", "The patient's own", d.boughtOn ? `bought ${formatDate(d.boughtOn)}` : null]
    : ["Machine is", "A trial unit", "on loan from The Air Station"];

/* ---------- At a glance ---------- */

function onCpap(p, days, start) {
  if (p.status === "awaiting_trial") {
    const b = p.trialBooking;
    return ["On CPAP", "Not started", b.booked ? `mask fitting ${formatDate(b.date)}` : "mask fitting not booked yet"];
  }
  if (p.status === "trial_ended") return ["On CPAP", "No", `trial unit returned ${formatDate(p.afterTrial.date)}`];
  if (days == null || !p.journey[3].done) return ["On CPAP", "Not started", null];
  return ["On CPAP", p.status === "trial" ? `Trial, day ${p.trialDay} of 30` : `${days} days`, start ? `since ${formatDate(start)}` : null];
}

function Glance({ p }) {
  const t = p.therapy;
  const start = p.journey?.[3]?.date;
  const days = start ? Math.round((TODAY - new Date(start)) / 864e5) : null;
  const next = dueItems(p)[0]; // next step, mask change or service, earliest first
  return (
    <KeyValues
      metric
      rows={[
        ["Diagnosis", p.diagnosis ? `${p.diagnosis.severity} sleep apnoea` : "Waiting for sleep test", p.diagnosis ? `AHI ${p.diagnosis.ahi} before CPAP` : null],
        onCpap(p, days, start),
        ["Nights with 4h or more", t ? `${t.compliancePct}%` : "—", t ? `${p.status === "trial_ended" ? "during the trial" : "last 30 nights"} · goal 70%` : null],
        ["AHI on CPAP", t ? num(t.avgAhi) : "—", t ? `${ahiSeverity(t.avgAhi)} · goal under 5` : null],
        ["Next", next ? next.label : "—", next ? `${isOverdue(next.date) ? "Overdue since" : "Due"} ${formatDate(next.date)}` : null],
      ]}
    />
  );
}

/* ---------- Journey: referral to long-term CPAP, or to the trial unit going back ---------- */

// Journey dates: day and month only, with the year when it isn't this year.
const stepDate = (iso) => (new Date(iso).getFullYear() === TODAY.getFullYear() ? formatShortDate(iso) : formatDate(iso));

function Journey({ p }) {
  const j = p.journey;
  const b = p.studyBooking;
  const steps = [
    { label: "Referred", note: stepDate(j[0].date), done: j[0].done },
    {
      label: "Sleep test",
      note: j[1].done ? stepDate(j[1].date) : b?.booked ? `Booked for ${stepDate(b.date)}` : "Not booked yet",
      done: j[1].done,
    },
    {
      label: "CPAP trial",
      note: j[3].done ? stepDate(j[3].date)
        : p.status === "awaiting_trial" ? (p.trialBooking.booked ? `Mask fitting ${stepDate(p.trialBooking.date)}` : "Not booked yet")
        : "",
      done: j[3].done,
    },
    {
      label: "Trial review",
      note: j[7].date ? `${j[7].done ? "" : "Due "}${stepDate(j[7].date)}` : "",
      done: j[7].done,
    },
    // After the review: bought the machine (CPAP adoption), or returned the trial unit.
    ...(p.afterTrial?.outcome === "returned"
      ? [{ label: "Returned trial unit", note: `${stepDate(p.afterTrial.date)} · Next: ${p.afterTrial.next}`, done: true }]
      : [
          ...(p.afterTrial?.outcome === "bought" ? [{ label: "Bought CPAP", note: stepDate(p.afterTrial.date), done: true }] : []),
          { label: p.status === "dropped_off" ? "Stopped using CPAP" : "Long-term CPAP", note: "", done: j[8].done },
        ]),
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <ProgressIndicator spaceEqually currentIndex={current === -1 ? steps.length : current}>
      {steps.map((s) => (
        <ProgressStep key={s.label} label={s.label} secondaryLabel={s.note} />
      ))}
    </ProgressIndicator>
  );
}

/* ---------- Shared pieces ---------- */

// metric: key numbers (larger, in columns set apart by space); otherwise plain details.
function KeyValues({ rows, metric = false }) {
  return (
    <dl className={metric ? "at-metrics" : "at-kv"}>
      {rows.map(([k, v, note]) => (
        <div key={k} className="at-stack-02">
          <dt className="at-helper">{k}</dt>
          <dd className={metric ? "at-metric-value" : "at-body"}>{v}</dd>
          {note && <dd className="at-helper">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

function ReportList({ reports }) {
  if (!reports.length)
    return (
      <EmptyState icon={Document} title="No reports yet" />
    );
  return (
    <ul className="at-stack-03">
      {reports.map((r) => (
        <li key={r.id}>
          <Tile>
            <div className="at-row">
              <div className="at-cluster">
                <Document size={24} aria-hidden="true" />
                <div>
                  <p className="at-body">{r.title}</p>
                  <p className="at-helper">{r.format || "PDF"} · {formatDate(r.date)}</p>
                </div>
              </div>
              <Button kind="tertiary" size="md" renderIcon={Download}>Download</Button>
            </div>
          </Tile>
        </li>
      ))}
    </ul>
  );
}
