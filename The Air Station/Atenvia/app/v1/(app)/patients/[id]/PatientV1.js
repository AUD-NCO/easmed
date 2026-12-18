"use client";

// V1 patient page, after the earlier screen direction: four tabs (Patient card, Sleep report,
// CPAP report, Clinical notes), with doctors' feedback applied:
//   Sleep report  - Read in order: is the study valid, then breathing events, then oxygen, heart rate
//                   and stages (Dr Shaun). Numbers before charts, written summary last (Dr Lee).
//                   Central AHI, REM AHI, hypoxic burden, sleep efficiency, hypnogram and heart rate
//                   (Dr Riane, Dr Kugan).
//   CPAP report   - Usage goal spelt out (Dr Riane). Device settings at the top, label beside value
//                   (Dr Shaun, Dr Lee). Usage, then AHI, then pressure and leak (Dr Shaun). Central AHI
//                   apart from AHI (Dr Riane). Pressure as P95 against the set range (Dr Lee, Dr Shaun).
//                   Bar charts with benchmark lines, or the same data as a table (Dr Lee, Dr Shaun).
//   Clinical notes - Plain notes, no @ or # codes (Dr Shaun, Dr Riane). Says who can read them (Dr Kugan).
//                   Search within notes. Copy a summary for the hospital record.
// Carbon only: Grid/Column, Breadcrumb, Tabs, Tile, Button, Link, StructuredList, ContentSwitcher,
// Dropdown, DataTable parts, Accordion, Search, TextArea, FileUploaderButton, and Carbon Charts.

import { useMemo, useState } from "react";
import Chart from "@/components/Chart";
import { useRouter } from "next/navigation";
import {
  Accordion,
  AccordionItem,
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  ContentSwitcher,
  DismissibleTag,
  Dropdown,
  FileUploaderButton,
  Grid,
  Layer,
  Link,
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
  InlineNotification,
} from "@carbon/react";
import { Copy, Document, Download, View } from "@carbon/icons-react";
import clinics from "@/data/clinics.json";
import { useV1 } from "@/components/v1/Shell";
import { formatDate, hrs, num } from "@/lib/format";
import {
  STAGE_NAMES,
  USAGE_GOAL,
  addDays,
  ahiSeverity,
  attentionOf,
  filesOf,
  nightsOf,
  pressureRange,
  profileOf,
  sleepStudyOf,
  stageOf,
} from "@/lib/v1";
import { BRAND, LINE_GOAL, LINE_LIMIT, LINE_SET } from "@/lib/status";
import StatusLabel from "@/components/StatusLabel";


const TABS = ["card", "sleep", "cpap", "notes"];
const toLocal = (iso) => new Date(`${iso}T00:00:00`);

export default function PatientV1({ patient: p, initialTab }) {
  const router = useRouter();
  const [tab, setTab] = useState(Math.max(0, TABS.indexOf(initialTab)));
  const flag = attentionOf(p);
  const go = (href) => (e) => { e.preventDefault(); router.push(href); };

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-stack-05">
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/v1/dashboard" onClick={go("/v1/dashboard")}>Dashboard</BreadcrumbItem>
            <BreadcrumbItem href="/v1/patients" onClick={go("/v1/patients")}>Patients</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>{p.name}</BreadcrumbItem>
          </Breadcrumb>
          <div className="at-stack-02">
            <div className="at-cluster">
              <h1 className="at-page-title">{p.name}</h1>
              {flag && <StatusLabel text={flag} />}
            </div>
            <p className="at-body">
              {p.sex === "M" ? "Male" : "Female"}, {p.age} · ID {p.id} · {p.status === "trial" ? `PAP trial, day ${p.trialDay}` : stageOf(p)}{p.device ? " · CPAP" : ""} · Referred by {p.referringDoctor}
            </p>
          </div>
        </div>
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section-sm">
        <Tabs selectedIndex={tab} onChange={({ selectedIndex }) => setTab(selectedIndex)}>
          <TabList aria-label="Patient" className="at-tabs-full">
            <Tab>Patient card</Tab>
            <Tab>Sleep report</Tab>
            <Tab>CPAP report</Tab>
            <Tab>Clinical notes</Tab>
          </TabList>
          <TabPanels>
            <TabPanel><PatientCard p={p} /></TabPanel>
            <TabPanel><SleepReport p={p} /></TabPanel>
            <TabPanel><CpapReport p={p} /></TabPanel>
            <TabPanel><ClinicalNotes p={p} /></TabPanel>
          </TabPanels>
        </Tabs>
      </Column>
    </Grid>
  );
}

/* ---------- Shared pieces ---------- */

function Section({ title, aside, children }) {
  return (
    <Tile>
      <div className="at-v1-tile-head">
        <h2 className="at-heading">{title}</h2>
        {aside}
      </div>
      {children}
    </Tile>
  );
}

// Label above value, two columns.
function Details({ rows }) {
  return (
    <dl className="at-v1-two">
      {rows.map(([k, v]) => (
        <div key={k} className="at-stack-02">
          <dt className="at-helper">{k}</dt>
          <dd className="at-body">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

// A strip of numbers: label, value, note.
function Metrics({ items }) {
  return (
    <dl className="at-v1-metrics">
      {items.map(([k, v, note]) => (
        <div key={k}>
          <dt className="at-helper">{k}</dt>
          <dd className="at-v1-value">{v}</dd>
          {note && <dd className="at-helper">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

function SummaryAccordion({ title, paragraphs }) {
  return (
    <Accordion>
      <AccordionItem title={title}>
        <div className="at-stack-03">
          <p className="at-helper">Written automatically from the numbers above. Check it against them.</p>
          {paragraphs.map((t, i) => <p key={i} className="at-body">{t}</p>)}
        </div>
      </AccordionItem>
    </Accordion>
  );
}

/* ---------- Patient card ---------- */

function PatientCard({ p }) {
  const x = profileOf(p);
  const files = filesOf(p);
  const clinic = clinics.find((c) => c.id === p.clinicId);
  return (
    <div className="at-stack-05">
      <Section title="Personal details">
        <Details
          rows={[
            ["Patient ID", p.id],
            ["Date created", formatDate(p.referredOn)],
            ["Full name", p.name],
            ["Date of birth", formatDate(p.dob)],
            ["Sex", p.sex === "M" ? "Male" : "Female"],
            ["Mobile number", p.phone],
            ["Home address", x.address],
            ["Email", p.email],
            ["Citizenship", x.citizenship],
            ["Preferred language", x.language],
          ]}
        />
      </Section>

      <Section title="Caregiver">
        {x.caregiver ? (
          <Details rows={[["Full name", x.caregiver.name], ["Relationship", x.caregiver.relation], ["Mobile number", x.caregiver.phone], ["Home address", x.caregiver.address]]} />
        ) : (
          <p className="at-body">No caregiver on record.</p>
        )}
      </Section>

      <Section title="Attached files" aside={<span className="at-helper">{files.length} files</span>}>
        <ul className="at-v1-files">
          {files.map((f) => (
            <li key={f.id}>
              <div className="at-cluster">
                <Document size={24} aria-hidden="true" />
                <div>
                  <p className="at-body">{f.name}</p>
                  <p className="at-helper">{f.size} · Uploaded by {f.by} · {formatDate(f.date)}</p>
                </div>
              </div>
              <div className="at-cluster">
                <Button kind="ghost" size="md" hasIconOnly renderIcon={View} iconDescription={`View ${f.name}`} />
                <Button kind="ghost" size="md" hasIconOnly renderIcon={Download} iconDescription={`Download ${f.name}`} />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Referral">
        <Details rows={[["Referral location", clinic?.name], ["Referring doctor", p.referringDoctor], ["Referred on", formatDate(p.referredOn)]]} />
      </Section>

      <Section title="Clinical profile">
        <Details
          rows={[
            ["Height", `${x.height} cm`],
            ["Weight", `${x.weight} kg`],
            ["BMI", x.bmi],
            ["Diagnosis", p.diagnosis ? `${p.diagnosis.severity} obstructive sleep apnoea (AHI ${p.diagnosis.ahi})` : "Waiting for sleep test"],
            ["Medical history", x.history],
          ]}
        />
      </Section>
    </div>
  );
}

/* ---------- Sleep report ---------- */

function SleepReport({ p }) {
  const s = useMemo(() => sleepStudyOf(p), [p]);
  if (!s) {
    const b = p.studyBooking;
    return <Tile><p className="at-body">{b?.booked ? `${b.type} booked for ${formatDate(b.date)}. The report shows here once it's scored.` : "The sleep test has not been booked yet."}</p></Tile>;
  }
  const valid = s.efficiency >= 70 && s.tst >= 4;
  const lineOptions = (title, group, left) => ({
    title,
    height: "240px",
    theme: "white",
    curve: group === "Sleep stage" ? "curveStepAfter" : "curveMonotoneX",
    points: { enabled: false },
    legend: { enabled: false },
    toolbar: { enabled: false },
    color: { scale: { [group]: BRAND } },
    axes: { bottom: { mapsTo: "date", scaleType: "time" }, left },
  });

  return (
    <div className="at-stack-05">
      <Tile>
        <div className="at-row">
          <div className="at-stack-02">
            <div className="at-cluster">
              <h2 className="at-heading">{s.severity} obstructive sleep apnoea</h2>
              <StatusLabel text={valid ? "Valid study" : "Check study validity"} />
            </div>
            <p className="at-helper">{s.type} · {formatDate(s.date)} · {s.start} to {s.end}</p>
          </div>
          <Button kind="tertiary" size="md" renderIcon={Download}>Download report</Button>
        </div>
      </Tile>

      <Section title="1. Is the study valid?">
        <Metrics
          items={[
            ["Study time", hrs(s.studyHrs), `${s.start} to ${s.end}`],
            ["Total sleep time", hrs(s.tst)],
            ["Sleep efficiency", `${s.efficiency}%`, "Sleep time ÷ study time"],
            ["Sleep onset", `${s.latencyMin} min`, "Time to fall asleep"],
          ]}
        />
      </Section>

      <Section title="2. Breathing events">
        <Metrics
          items={[
            ["AHI (3%)", num(s.ahi), `events per hour · ${ahiSeverity(s.ahi)}`],
            ["RDI", num(s.rdi), "events per hour"],
            ["ODI", num(s.odi), "oxygen drops per hour"],
            ["Central AHI", num(s.cahi), "central events per hour"],
            ["REM AHI", num(s.remAhi), "events per hour in REM"],
          ]}
        />
      </Section>

      <Section title="3. Oxygen, heart rate and sleep stages">
        <div className="at-stack-05">
          <Metrics
            items={[
              ["Mean SpO2", `${s.spo2Mean}%`],
              ["Lowest SpO2", `${s.spo2Lowest}%`],
              ["Time below 90%", `${s.t90}%`, "of sleep time"],
              ["Hypoxic burden", num(s.hypoxicBurden), "%·min per hour"],
            ]}
          />
          <Metrics
            items={[
              ["Heart rate, mean", `${s.pulseMean} bpm`],
              ["Heart rate, lowest", `${s.pulseMin} bpm`],
              ["Heart rate, highest", `${s.pulseMax} bpm`],
              ["REM", `${s.stages.rem}%`, "of sleep time"],
              ["Light", `${s.stages.light}%`, "of sleep time"],
              ["Deep", `${s.stages.deep}%`, "of sleep time"],
            ]}
          />
        </div>
      </Section>

      <TableContainer title="Body position" description="Sleep time and AHI in each position">
        <Table size="lg">
          <TableHead>
            <TableRow>
              {["Position", "Sleep (min)", "Sleep (%)", "AHI (events per hour)", "Severity"].map((h) => <TableHeader key={h}>{h}</TableHeader>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {s.positions.map((r) => (
              <TableRow key={r.name}>
                <TableCell>{r.name}</TableCell>
                <TableCell>{r.mins}</TableCell>
                <TableCell>{r.pct}%</TableCell>
                <TableCell>{num(r.ahi)}</TableCell>
                <TableCell>{ahiSeverity(r.ahi)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Section title="Through the night">
        <div className="at-stack-07">
          <Chart type="line"
            data={s.hypnogram}
            options={lineOptions("Hypnogram", "Sleep stage", {
              mapsTo: "value",
              title: "Stage",
              domain: [1, 4],
              ticks: { values: [1, 2, 3, 4], formatter: (v) => STAGE_NAMES[v] ?? "" },
            })}
          />
          <Chart type="line"
            data={s.heartRate}
            options={lineOptions("Heart rate", "Heart rate", { mapsTo: "value", title: "Beats per minute" })}
          />
        </div>
      </Section>

      <SummaryAccordion
        title="Written summary"
        paragraphs={[
          `AHI was ${s.ahi} events per hour, consistent with ${s.severity.toLowerCase()} obstructive sleep apnoea. RDI was ${s.rdi} and ODI ${s.odi}. Central AHI was ${s.cahi}, and AHI in REM sleep was ${s.remAhi}.`,
          `Total sleep time was ${hrs(s.tst)} over a study time of ${hrs(s.studyHrs)}, a sleep efficiency of ${s.efficiency}%. Mean SpO2 was ${s.spo2Mean}%, lowest ${s.spo2Lowest}%, with ${s.t90}% of sleep below 90%.`,
          `AHI was ${s.positions[0].ahi} on the back and ${s.positions[4].ahi} off the back, which suggests a positional component.`,
        ]}
      />
    </div>
  );
}

/* ---------- CPAP report ---------- */

const PERIODS = [
  { id: "7", label: "Last 7 nights", days: 7 },
  { id: "30", label: "Last 30 nights", days: 30 },
  { id: "90", label: "Last 90 nights", days: 90 },
  { id: "all", label: "Whole period", days: null },
];

function CpapReport({ p }) {
  const all = useMemo(() => nightsOf(p), [p]);
  const trialStart = p.journey?.[3]?.date;
  const trialEnd = trialStart ? addDays(trialStart, 29) : null;
  const hasLongTerm = p.status !== "trial" && all.some((n) => n.date > trialEnd);
  const [phase, setPhase] = useState(hasLongTerm ? 1 : 0);
  const [period, setPeriod] = useState(PERIODS[1]);
  const [view, setView] = useState(0);

  if (!p.therapy || !all.length) {
    return <Tile><p className="at-body">CPAP data shows here once the PAP trial starts.</p></Tile>;
  }

  const inPhase = all.filter((n) => (phase === 0 ? n.date <= trialEnd : n.date > trialEnd));
  const nights = period.days ? inPhase.slice(-period.days) : inPhase;
  const used = nights.filter((n) => n.hours > 0);
  const avg = (arr, k) => (arr.length ? arr.reduce((s, x) => s + (x[k] || 0), 0) / arr.length : null);
  const p95 = (arr, k) => {
    const v = arr.map((x) => x[k]).filter((x) => x != null).sort((a, b) => a - b);
    return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.95))] : null;
  };
  const over4 = nights.filter((n) => n.hours >= USAGE_GOAL.hours).length;
  const pct = nights.length ? Math.round((over4 / nights.length) * 100) : 0;
  const met = pct >= USAGE_GOAL.pct;
  const { min, max } = pressureRange(p);
  const phaseDay = phase === 0 ? Math.min(30, inPhase.length) : inPhase.length;
  const d = p.device;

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
    <div className="at-stack-05">
      <div className="at-inline">
        <ContentSwitcher size="lg" selectedIndex={phase} onChange={({ index }) => setPhase(index)} className="at-field">
          <Switch name="trial" text="PAP trial" />
          <Switch name="long" text="Long-term" disabled={!hasLongTerm} />
        </ContentSwitcher>
        <div className="at-field">
          <Dropdown id="cpap-period" titleText="Period" hideLabel label="Period" size="lg" items={PERIODS} itemToString={(x) => x?.label ?? ""} selectedItem={period} onChange={({ selectedItem }) => setPeriod(selectedItem)} />
        </div>
        <p className="at-body at-field-text">{formatDate(nights[0]?.date)} – {formatDate(nights[nights.length - 1]?.date)}</p>
      </div>

      <InlineNotification
        kind={met ? "success" : "warning"}
        lowContrast
        hideCloseButton
        title={met ? "Usage goal met" : "Below the usage goal"}
        subtitle={`4h or more on ${over4} of ${nights.length} nights (${pct}%). Goal: 4h or more on ${USAGE_GOAL.pct}% of nights.${phase === 0 ? ` Trial day ${phaseDay} of 30.` : ` Day ${phaseDay} on long-term CPAP.`}`}
      />

      <Section title="Device configuration" aside={<StatusLabel text={`Connected to ${d.cloud}`} tone="success" />}>
        <StructuredListWrapper isCondensed aria-label="Device configuration">
          <StructuredListBody>
            {[
              ["Device", `${d.brand} ${d.model}`, "Serial number", d.serial],
              ["Mask", `${p.mask.model}, ${p.mask.type.toLowerCase()}, size ${p.mask.size}`, "Mode", d.brand === "ResMed" ? "AutoSet (APAP)" : "autoCPAP (APAP)"],
              ["Pressure range (set)", `${min}–${max} cmH2O`, "Ramp", "20 min from 4 cmH2O"],
              ["Pressure relief", d.brand === "ResMed" ? "EPR 3, full time" : "softPAP 2", "Humidifier", "On, level 4"],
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
      </Section>

      <Section title="Key metrics">
        <Metrics
          items={[
            ["1. Average use", hrs(avg(nights, "hours")), "per night, all nights"],
            ["1. Nights 4h or more", `${pct}%`, `${over4} of ${nights.length} nights`],
            ["2. AHI", num(avg(used, "ahi")), `events per hour · ${ahiSeverity(avg(used, "ahi"))}`],
            ["2. Central AHI", num(avg(used, "cahi")), "central events per hour"],
            ["3. Pressure (P95)", `${num(p95(used, "p95"))} cmH2O`, `Set range ${min}–${max} cmH2O`],
            ["3. Mask leak (P95)", `${num(p95(used, "leak"))} L/min`, `Limit ${d.brand === "ResMed" ? 24 : 40} L/min`],
          ]}
        />
      </Section>

      <Tile>
        <div className="at-v1-tile-head">
          <h2 className="at-heading">Night by night</h2>
          <ContentSwitcher size="md" selectedIndex={view} onChange={({ index }) => setView(index)} className="at-field">
            <Switch name="charts" text="Charts" />
            <Switch name="table" text="Table" />
          </ContentSwitcher>
        </div>
        {view === 0 ? (
          <div className="at-stack-07">
            {bar("Usage (hours per night)", "Hours used", "hours", { title: "Hours", thresholds: [{ value: 4, label: "4-hour goal", fillColor: LINE_GOAL }] })}
            {bar("AHI (events per hour)", "AHI", "ahi", {
              title: "Events per hour",
              thresholds: [
                { value: 5, label: "5: mild", fillColor: LINE_GOAL },
                { value: 15, label: "15: moderate", fillColor: LINE_LIMIT },
              ],
            })}
            {bar("Pressure, 95th percentile (cmH2O)", "Pressure P95", "p95", {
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
        <p className="at-helper at-section-sm">Data from {d.cloud}.</p>
      </Tile>

      <SummaryAccordion
        title="Written summary"
        paragraphs={[
          `Over ${nights.length} nights, average use was ${hrs(avg(nights, "hours"))} per night, with 4 hours or more on ${pct}% of nights. ${met ? "This meets" : "This is below"} the goal of 70%.`,
          `Average AHI on CPAP was ${num(avg(used, "ahi"))} events per hour, including ${num(avg(used, "cahi"))} central. Pressure at the 95th percentile was ${num(p95(used, "p95"))} cmH2O within a set range of ${min}–${max} cmH2O, and mask leak at the 95th percentile was ${num(p95(used, "leak"))} L/min.`,
        ]}
      />
    </div>
  );
}

/* ---------- Clinical notes ---------- */

function ClinicalNotes({ p }) {
  const { user } = useV1();
  const [notes, setNotes] = useState(p.notes);
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [reply, setReply] = useState("");
  const [copied, setCopied] = useState(false);

  const needle = q.trim().toLowerCase();
  const shown = [...notes]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((n) => !needle || [n.body, n.author, n.role, n.org].some((s) => (s || "").toLowerCase().includes(needle)));

  const add = (body, extra = {}) =>
    setNotes((x) => [...x, { id: `local-${Date.now()}`, author: user.name, org: "Clinic", role: user.role, date: new Date().toISOString(), body, ...extra }]);

  function post(e) {
    e.preventDefault();
    if (!text.trim()) return;
    add(text.trim(), { attachment: file?.name ?? null });
    setText("");
    setFile(null);
  }

  function copySummary() {
    const t = p.therapy;
    const lines = [
      `${p.name} (ID ${p.id})`,
      p.diagnosis ? `Sleep test ${formatDate(p.diagnosis.date)}: AHI ${p.diagnosis.ahi}, ${p.diagnosis.severity.toLowerCase()} OSA` : "Sleep test: not done yet",
      t ? `CPAP, last 30 nights: 4h or more on ${t.compliancePct}% of nights, average use ${hrs(t.avgUsageHrs)}, AHI ${t.avgAhi}, leak P95 ${t.leak95} L/min, pressure P95 ${t.pressure95} cmH2O` : null,
      `Copied from Atenvia on ${formatDate(new Date().toISOString())}`,
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="at-stack-05">
      <Tile>
        <div className="at-row">
          <div>
            <h2 className="at-heading">Copy a summary for your hospital record</h2>
            <p className="at-helper">Patient ID, sleep test result, and the last 30 nights of usage, AHI, leak and pressure, ready to paste.</p>
          </div>
          <Button kind="tertiary" size="md" renderIcon={Copy} onClick={copySummary}>{copied ? "Copied" : "Copy summary"}</Button>
        </div>
      </Tile>

      {/* Same three zones as V2: write (closed off by a divider), find, read. One card, one left edge. */}
      <Tile>
        <div className="at-notes">
          <h2 className="at-heading">Notes</h2>
          <Layer>
            <form className="at-notes-compose" onSubmit={post}>
              <TextArea
                id="v1-note"
                labelText="New note"
                hideLabel
                helperText="Seen only by your clinic and The Air Station's clinical team."
                placeholder="Write a note, for example what to change and when to review."
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="at-row">
                {file ? (
                  <DismissibleTag type="gray" text={file.name} title="Remove attachment" onClose={() => setFile(null)} />
                ) : (
                  <FileUploaderButton labelText="Attach PDF" accept={[".pdf"]} buttonKind="tertiary" size="md" disableLabelChanges multiple={false} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                )}
                <Button type="submit" size="md" disabled={!text.trim()}>Post note</Button>
              </div>
            </form>
            <div className="at-notes-tools at-notes-tools--single">
              <Search id="note-search" size="md" labelText="Search notes" placeholder="Search notes by word, author or role" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </Layer>
          {needle && <p className="at-helper">{shown.length} note{shown.length === 1 ? "" : "s"} with “{q.trim()}”</p>}

          <ol className="at-note-list" aria-label="Notes, newest first">
            {shown.length === 0 && <li className="at-note at-body">{notes.length ? "No notes match." : "No notes yet."}</li>}
            {shown.map((n) => (
              <li key={n.id} className="at-note">
                <p className="at-note-meta">
                  <span className="at-note-author">{n.author}</span>
                  <span className="at-helper">{n.org === "Clinic" || n.org === n.role ? n.role : `${n.role}, ${n.org}`} · {formatDate(n.date)}</span>
                </p>
                <p className="at-body">{n.body}</p>
                {n.attachment && (
                  <div><Link href="#" renderIcon={Document} onClick={(e) => e.preventDefault()}>{n.attachment}</Link></div>
                )}
                {replyTo === n.id ? (
                  <form
                    className="at-stack-03"
                    onSubmit={(e) => { e.preventDefault(); if (!reply.trim()) return; add(`Reply to ${n.author}: ${reply.trim()}`); setReply(""); setReplyTo(null); }}
                  >
                    <TextArea id={`reply-${n.id}`} labelText={`Reply to ${n.author}`} rows={2} value={reply} onChange={(e) => setReply(e.target.value)} />
                    <div className="at-cluster">
                      <Button type="submit" size="sm" disabled={!reply.trim()}>Post reply</Button>
                      <Button kind="ghost" size="sm" onClick={() => { setReplyTo(null); setReply(""); }}>Cancel</Button>
                    </div>
                  </form>
                ) : (
                  <div><Link href="#" onClick={(e) => { e.preventDefault(); setReplyTo(n.id); }}>Reply</Link></div>
                )}
              </li>
            ))}
          </ol>
        </div>
      </Tile>
    </div>
  );
}
