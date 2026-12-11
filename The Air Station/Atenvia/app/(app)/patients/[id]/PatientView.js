"use client";

// Patient page, built for a doctor reviewing therapy and writing a note in one sitting.
//   Header: who the patient is, whether they need attention, Share (behaviour to be decided).
//   Journey: the five steps across the page.
//   Left (tabs): Therapy first, then Sleep test, Reports, Profile.
//   Right: notes beside the data, oldest to newest, filter by who wrote them, note box at the bottom.
//
// Carbon only: Grid/Column, Breadcrumb, Tabs (contained), Layer, Tile, TextArea, FileUploaderButton,
// DismissibleTag, Button, Dropdown, DatePicker, ProgressIndicator, Tag, Link,
// and Carbon Charts (SimpleBarChart, set to black through its own options).
// The at-* classes come from app/carbon.scss (Carbon type and spacing tokens).

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import NextLink from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  Button,
  Column,
  Dropdown,
  DatePicker,
  DatePickerInput,
  DismissibleTag,
  FileUploaderButton,
  Grid,
  Layer,
  Link,
  ProgressIndicator,
  ProgressStep,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Tag,
  TextArea,
  Tile,
} from "@carbon/react";
import { Document, Download, Share } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatDate, formatShortDate, hrs, num, timeAgo } from "@/lib/format";
import { flagOf } from "@/lib/patient";

// Carbon Charts draws with the DOM, so it only renders in the browser.
const SimpleBarChart = dynamic(() => import("@carbon/charts-react").then((m) => m.SimpleBarChart), { ssr: false });

const TABS = ["therapy", "sleep", "reports", "profile"];
const DAY = 864e5;
const addDays = (iso, n) => new Date(new Date(iso).getTime() + n * DAY).toISOString().slice(0, 10);

export default function PatientView({ patient: p, initialTab }) {
  const { user } = useAppSession();
  const [tab, setTab] = useState(Math.max(0, TABS.indexOf(initialTab)));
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
              <NextLink href="/patients">Patients</NextLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>{p.name}</BreadcrumbItem>
          </Breadcrumb>
          <div className="at-stack-03">
            <div className="at-row">
              <div className="at-cluster">
                <h1 className="at-page-title">{p.name}</h1>
                {flag && <Tag type="gray">{flag}</Tag>}
              </div>
              <Button kind="tertiary" size="md" renderIcon={Share}>Share</Button>
            </div>
            <p className="at-body">
              {p.sex === "M" ? "Male" : "Female"}, {p.age} · ID {p.id} · Referred by {p.referringDoctor} on {formatDate(p.referredOn)}
            </p>
          </div>
        </div>
      </Column>
      <Column sm={4} md={8} lg={16} className="at-section-sm">
        <Journey p={p} />
      </Column>

      {/* Left: the data the doctor reviews. Therapy first. */}
      <Column sm={4} md={8} lg={10} className="at-section">
        <Tabs selectedIndex={tab} onChange={({ selectedIndex }) => setTab(selectedIndex)}>
          <TabList aria-label="Patient data" contained fullWidth>
            <Tab>Therapy</Tab>
            <Tab>Sleep test</Tab>
            <Tab>Reports</Tab>
            <Tab>Profile</Tab>
          </TabList>
          <TabPanels>
            <TabPanel><Layer><Therapy p={p} /></Layer></TabPanel>
            <TabPanel><Layer><SleepTest p={p} /></Layer></TabPanel>
            <TabPanel><Layer><ReportList reports={reports} /></Layer></TabPanel>
            <TabPanel><Layer><Profile p={p} /></Layer></TabPanel>
          </TabPanels>
        </Tabs>
      </Column>

      {/* Right: notes beside the data, exactly as tall as the data panel; history scrolls inside, note box at the bottom. */}
      <Column sm={4} md={8} lg={6} className="at-section at-notes-col">
        <Tile className="at-notes-panel">
          <Notes notes={notes} user={user} onAdd={(n) => setNotes((x) => [...x, n])} />
        </Tile>
      </Column>
    </Grid>
  );
}

/* ---------- Notes: in the order they were written, newest just above the note box ---------- */

// Who wrote a note, for the filter: the clinic (doctors and nurses), The Air Station, or a sleep specialist.
const NOTE_GROUPS = [
  { id: "all", label: "Everyone" },
  { id: "Clinic", label: "Doctors" },
  { id: "The Air Station", label: "The Air Station" },
  { id: "Sleep specialist", label: "Sleep specialists" },
];
const whoLine = (n) => (n.org === "Clinic" ? n.role : n.org);

function Notes({ notes, user, onAdd }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [group, setGroup] = useState(NOTE_GROUPS[0]);
  const listRef = useRef(null);
  const pinned = useRef(true); // keep the list scrolled to the newest note until the reader scrolls up

  function post(e) {
    e?.preventDefault();
    if (!text.trim()) return;
    onAdd({
      id: `local-${Date.now()}`,
      author: user.name,
      org: "Clinic",
      role: user.role,
      date: new Date().toISOString(),
      body: text.trim(),
      attachment: file ? file.name : null,
    });
    setText("");
    setFile(null);
    setGroup(NOTE_GROUPS[0]);
    pinned.current = true;
  }

  const sorted = [...notes].sort((a, b) => a.date.localeCompare(b.date));
  const count = (id) => (id === "all" ? notes.length : notes.filter((n) => n.org === id).length);
  const shown = group.id === "all" ? sorted : sorted.filter((n) => n.org === group.id);

  // Open on the newest notes and stay there while the panel settles (the chart beside it loads
  // later and changes the panel's height). Once the reader scrolls up, leave the scroll alone.
  const toBottom = () => { const el = listRef.current; if (el && pinned.current) el.scrollTop = el.scrollHeight; };
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ro = new ResizeObserver(toBottom);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(toBottom, [notes.length, group]);

  return (
    <div className="at-notes">
      <div className="at-row">
        <h2 className="at-heading">Notes</h2>
        <Dropdown
          id="note-filter"
          type="inline"
          size="lg"
          titleText="Show notes from"
          hideLabel
          label="Show notes from"
          items={NOTE_GROUPS}
          itemToString={(g) => (g ? `${g.label} (${count(g.id)})` : "")}
          selectedItem={group}
          onChange={({ selectedItem }) => { pinned.current = true; setGroup(selectedItem); }}
        />
      </div>

      <div
        className="at-notes-list"
        ref={listRef}
        onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24; }}
      >
      {shown.length === 0 ? (
        <p className="at-body">{notes.length === 0 ? "No notes yet." : `No notes from ${group.label.toLowerCase().replace("the air station", "The Air Station")}.`}</p>
      ) : (
          <Layer>
            <ol className="at-stack-03" aria-label="Notes, oldest first">
              {shown.map((n) => (
                <li key={n.id}>
                  <Tile>
                    <div className="at-stack-03">
                      <p className="at-body">{n.body}</p>
                      {n.attachment && (
                        <div>
                          <Link href="#" renderIcon={Document} onClick={(e) => e.preventDefault()}>{n.attachment}</Link>
                        </div>
                      )}
                      <p className="at-helper">
                        {formatDate(n.date)} · {n.author}, {whoLine(n)}
                      </p>
                    </div>
                  </Tile>
                </li>
              ))}
            </ol>
          </Layer>
      )}
      </div>

      <div>
        <Layer>
          <form className="at-stack-03" onSubmit={post}>
            <TextArea
              id="note"
              labelText="Add a note"
              hideLabel
              placeholder="Write a note. The Air Station team sees it too."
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
  const nightsAll = p.nights;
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

  const [option, setOption] = useState(options.find((o) => o.id === "last30") ?? options[0]);
  const [range, setRange] = useState([option.from, option.to]);

  const nights = useMemo(
    () => nightsAll.filter((n) => (!range[0] || n.date >= range[0]) && (!range[1] || n.date <= range[1])),
    [nightsAll, range]
  );

  if (!p.therapy) {
    return <p className="at-body">Therapy data shows here once the CPAP trial starts.</p>;
  }

  const used = nights.filter((n) => n.hours > 0);
  const over4 = nights.filter((n) => n.hours >= 4).length;
  const pct = nights.length ? Math.round((over4 / nights.length) * 100) : null;
  const avg = (arr, k) => (arr.length ? arr.reduce((s, x) => s + (x[k] || 0), 0) / arr.length : null);
  const leaks = used.map((n) => n.leak).sort((a, b) => a - b);
  const leak95 = leaks.length ? leaks[Math.min(leaks.length - 1, Math.floor(leaks.length * 0.95))] : null;

  return (
    <div className="at-stack-05">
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
        ) : (
          <p className="at-body at-field-text">{formatDate(range[0])} – {formatDate(range[1])}</p>
        )}
      </div>

      <KeyValues
        rows={[
          ["Nights with 4h or more", pct == null ? "—" : `${pct}%`, `${over4} of ${nights.length} nights, goal 70%`],
          ["Average use", hrs(avg(nights, "hours"))],
          ["AHI on CPAP", num(avg(used, "ahi")), p.diagnosis ? `${p.diagnosis.ahi} before CPAP` : null],
          ["Mask leak, 95th percentile", leak95 == null ? "—" : `${num(leak95)} L/min`],
        ]}
      />

      <SimpleBarChart
        data={nights.map((n) => ({ group: "Hours used", date: toLocal(n.date), value: n.hours }))}
        options={{
          title: "Hours of use per night",
          height: "320px",
          theme: "white",
          legend: { enabled: false },
          toolbar: { enabled: false },
          color: { scale: { "Hours used": "#161616" } },
          axes: {
            bottom: { mapsTo: "date", scaleType: "time" },
            left: {
              mapsTo: "value",
              title: "Hours",
              thresholds: [{ value: 4, label: "4-hour goal", fillColor: "#161616" }],
            },
          },
        }}
      />
      <p className="at-helper">Data from {p.device.cloud}, updated {timeAgo(p.lastSync)}.</p>
    </div>
  );
}

/* ---------- Sleep test: the baseline ---------- */

function SleepTest({ p }) {
  const d = p.diagnosis;
  if (!d) {
    const b = p.studyBooking;
    return (
      <p className="at-body">
        {b?.booked ? `${b.type} booked for ${formatDate(b.date)}.` : "The sleep test has not been booked yet."}
      </p>
    );
  }
  const report = p.reports.find((r) => r.kind === "Sleep study");
  return (
    <div className="at-stack-07">
      <div className="at-stack-02">
        <h3 className="at-heading">{d.severity} obstructive sleep apnoea</h3>
        <p className="at-helper">{d.studyType} · {d.vendor} · {formatDate(d.date)}</p>
      </div>
      <KeyValues
        rows={[
          ["AHI", `${d.ahi}`, "events per hour"],
          ["ODI", `${d.odi}`, "drops in oxygen per hour"],
          ["Lowest oxygen level", `${d.lowestSpo2}%`],
          ["Total sleep time", hrs(d.totalSleepHrs)],
        ]}
      />
      {report && <ReportList reports={[report]} />}
    </div>
  );
}

/* ---------- Profile: everything else ---------- */

function Profile({ p }) {
  return (
    <div className="at-stack-07">
      <section className="at-stack-03">
        <h2 className="at-heading">Contact</h2>
        <KeyValues rows={[["Date of birth", formatDate(p.dob)], ["Phone", p.phone], ["Email", p.email]]} />
      </section>
      <section className="at-stack-03">
        <h2 className="at-heading">Referral</h2>
        <KeyValues rows={[["Referred by", p.referringDoctor], ["Referred on", formatDate(p.referredOn)]]} />
      </section>
      <section className="at-stack-03">
        <h2 className="at-heading">Equipment</h2>
        {p.device ? (
          <KeyValues
            rows={[
              ["CPAP machine", `${p.device.brand} ${p.device.model}`],
              ["Serial number", p.device.serial],
              ["Mask", `${p.mask.model}, ${p.mask.type.toLowerCase()}, size ${p.mask.size}`],
              ["Pressure range", p.therapy?.pressureRange ?? "—"],
              ["Next mask change", p.maskChangeDue ? formatDate(p.maskChangeDue) : "—"],
              ["Next machine service", p.serviceDue ? formatDate(p.serviceDue) : "—"],
            ]}
          />
        ) : (
          <p className="at-body">Set up after the sleep test and mask fitting.</p>
        )}
      </section>
    </div>
  );
}

/* ---------- Journey: the five steps ---------- */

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
    { label: "CPAP trial", note: j[3].date ? stepDate(j[3].date) : "", done: j[3].done },
    {
      label: "Trial review",
      note: j[7].date ? `${j[7].done ? "" : "Due "}${stepDate(j[7].date)}` : "",
      done: j[7].done,
    },
    { label: p.status === "dropped_off" ? "Stopped using CPAP" : "Long-term CPAP", note: "", done: j[8].done },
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

function KeyValues({ rows }) {
  return (
    <dl className="at-kv">
      {rows.map(([k, v, note]) => (
        <div key={k} className="at-stack-02">
          <dt className="at-helper">{k}</dt>
          <dd className="at-body">{v}</dd>
          {note && <dd className="at-helper">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

function ReportList({ reports }) {
  if (!reports.length) return <p className="at-body">No reports yet.</p>;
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
