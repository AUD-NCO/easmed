"use client";

// Patient list. Answers "where is each patient, and what's coming up?" at a glance.
// Carbon's standard table: size lg, five columns, Carbon's own 14 px cell text so the table, toolbar,
// content switcher and pagination share one height (48 px) and one text size, one short value per cell, every row one line.
// A grey tag always means the same thing: this patient needs attention.
//
// More filters (22 Dec review: Pam and the team look patients up by when they were referred or
// started CPAP): a "Filters" button opens two date ranges under the toolbar, like an advanced search,
// and each filter in use shows as a tag that clears it. Where the doctor saw the patient is the
// clinic switch in the top bar.
//
// Carbon only: Grid/Column, ContentSwitcher, DataTable (sorting, toolbar, search), Dropdown (inline),
// DatePicker (range), DismissibleTag, Layer, Pagination, Link, Button. The at-* classes come from app/carbon.scss (Carbon tokens).

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Column,
  ContentSwitcher,
  DataTable,
  DatePicker,
  DatePickerInput,
  DismissibleTag,
  Layer,
  Grid,
  Dropdown,
  Link,
  Pagination,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
} from "@carbon/react";
import { Download, Filter } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatDate, formatShortDate } from "@/lib/format";
import { dueItems, flagOf, isLongTerm, isOverdue } from "@/lib/patient";
import { inClinic } from "@/lib/session";
import { matchPatient } from "@/lib/search";
import StatusLabel from "@/components/StatusLabel";


// Same groups, names and order as the dashboard tiles.
const ALL_DOCTORS = "All referring doctors";
// A doctor's "Referred by" choice is remembered, and starts on their own patients (Dr Riane:
// a specialist shouldn't filter out other doctors' patients every visit).
const DOCTOR_KEY = "atenvia.referredBy";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "awaiting_study", label: "Waiting for sleep test", test: (p) => p.status === "awaiting_study" },
  { id: "awaiting_trial", label: "Waiting to start CPAP", test: (p) => p.status === "awaiting_trial" },
  { id: "trial", label: "On CPAP trial", test: (p) => p.status === "trial" },
  { id: "long_term", label: "On long-term CPAP", test: isLongTerm },
  { id: "attention", label: "Below usage goal", test: (p) => p.status === "non_compliant" || p.status === "dropped_off" },
];

// Five columns, one short value each, so every row reads as a single line.
const HEADERS = [
  { key: "name", header: "Patient" },
  { key: "flag", header: "Needs attention" },
  { key: "stage", header: "Stage" },
  { key: "nights", header: "Nights 4h+" },
  { key: "next", header: "Next due" },
];
// Fixed column widths (%), so columns stay put when the filter changes the rows shown.
const WIDTHS = { name: 24, flag: 24, stage: 14, nights: 14, next: 24 };
const WIDTHS_WITH_DOCTOR = { name: 20, flag: 20, stage: 12, nights: 12, next: 20, doctor: 16 };

function stageOf(p) {
  if (p.status === "awaiting_study") return { order: 0, label: "Sleep test" };
  if (p.status === "awaiting_trial") return { order: 1, label: "Starting CPAP" };
  if (p.status === "trial") return { order: 2, label: `Trial, day ${p.trialDay}` };
  if (p.status === "trial_ended") return { order: 4, label: "Trial ended" };
  return { order: 3, label: "Long-term" };
}

// The earliest dated item, as one line.
// Dates are calendar days ("2026-11-30"), read and written in local time so they never shift a day.
const toLocal = (iso) => (iso ? new Date(`${iso}T00:00:00`) : null);
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const startedOn = (p) => (p.journey[3].done ? p.journey[3].date : null);
const inRange = (d, [from, to]) => !!d && (!from || d >= from) && (!to || d <= to);
// The date filters: what each one reads from a patient, and how its tag reads.
const DATE_FILTERS = [
  { id: "referred", label: "Referred", of: (p) => p.referredOn },
  { id: "started", label: "Started CPAP", of: startedOn },
];
const NO_DATES = { referred: [null, null], started: [null, null] };

function nextOf(p) {
  if (p.status === "awaiting_study" && !p.studyBooking.booked) return { date: "", text: "Book sleep test" };
  if (p.status === "awaiting_trial" && !p.trialBooking.booked) return { date: "", text: "Book mask fitting" };
  if (p.status === "trial_ended") return { date: "", text: p.afterTrial.next };
  const d = dueItems(p)[0];
  if (!d) return null;
  return { date: d.date, text: isOverdue(d.date) ? `${d.label}, overdue` : `${d.label}, ${new Date(d.date).getFullYear() === TODAY.getFullYear() ? formatShortDate(d.date) : formatDate(d.date)}` };
}

export default function PatientsView({ patients: all, initialFilter }) {
  const router = useRouter();
  const { clinic, user, isInternal } = useAppSession();
  const [filter, setFilter] = useState(FILTERS.some((f) => f.id === initialFilter) ? initialFilter : "all");
  const [query, setQuery] = useState("");
  const [doctor, setDoctor] = useState(ALL_DOCTORS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dates, setDates] = useState(NO_DATES);
  const setDate = (id, range) => { setDates((d) => ({ ...d, [id]: range })); setPage(1); };
  const activeDates = DATE_FILTERS.filter((f) => dates[f.id][0] || dates[f.id][1]);

  const clinicPatients = useMemo(() => all.filter((p) => inClinic(p, clinic)), [all, clinic]);
  // Looked up from every patient, not just this clinic's: when the clinic changes, Carbon's DataTable
  // still holds the previous rows for one render, and those must still resolve.
  const byId = useMemo(() => Object.fromEntries(all.map((p) => [String(p.id), p])), [all]);

  // "Referred by" and its filter only appear when the account covers more than one doctor
  // (hospitals, group clinics). A single GP never sees them.
  const doctors = useMemo(() => [...new Set(clinicPatients.map((p) => p.referringDoctor))].sort(), [clinicPatients]);
  const manyDoctors = doctors.length > 1;

  useEffect(() => {
    if (isInternal) return;
    // Arriving from a dashboard "See all" link: show every referring doctor, so the count matches.
    if (initialFilter && initialFilter !== "all") return;
    const saved = localStorage.getItem(DOCTOR_KEY);
    if (saved && (saved === ALL_DOCTORS || doctors.includes(saved))) setDoctor(saved);
    else if (doctors.includes(user.name)) setDoctor(user.name);
  }, [isInternal, doctors, user.name, initialFilter]);
  const pickDoctor = (d) => { setDoctor(d); setPage(1); if (!isInternal) localStorage.setItem(DOCTOR_KEY, d); };
  const columns = manyDoctors ? [...HEADERS, { key: "doctor", header: "Referred by" }] : HEADERS;

  // Visible patients: patients needing attention first, then by journey stage.
  // While searching, best matches first, each with where it matched (see lib/search.js).
  const matches = useMemo(() => {
    if (!query.trim()) return null;
    return Object.fromEntries(clinicPatients.map((p) => [p.id, matchPatient(p, query)]).filter(([, m]) => m));
  }, [clinicPatients, query]);

  const visible = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter);
    return clinicPatients
      .filter(f.test)
      .filter((p) => doctor === ALL_DOCTORS || p.referringDoctor === doctor)
      .filter((p) => !matches || matches[p.id])
      .filter((p) => activeDates.every((f) => inRange(f.of(p), dates[f.id])))
      .sort((a, b) =>
        (matches ? matches[b.id].score - matches[a.id].score : 0) ||
        !!flagOf(b) - !!flagOf(a) || stageOf(a).order - stageOf(b).order || a.name.localeCompare(b.name));
  }, [clinicPatients, filter, matches, doctor, dates]); // eslint-disable-line react-hooks/exhaustive-deps

  // DataTable sorts on these plain values; cells are drawn from the patient record.
  const rows = visible.map((p) => ({
    id: p.id,
    name: p.name,
    flag: flagOf(p) ?? "",
    stage: stageOf(p).order,
    nights: p.therapy?.compliancePct ?? -1,
    next: nextOf(p)?.date ?? "",
    doctor: p.referringDoctor,
  }));

  function exportCsv() {
    const head = ["Patient", "ID", "Needs attention", "Stage", "Nights 4h+ (%)", "Next due", "Mask change", "Machine service", "Referring doctor"];
    const lines = visible.map((p) => [
      p.name, p.id, flagOf(p) ?? "", stageOf(p).label, p.therapy?.compliancePct ?? "",
      nextOf(p)?.text ?? "",
      p.maskChangeDue ?? "", p.serviceDue ?? "", p.referringDoctor,
    ]);
    const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `atenvia-patients-${clinic.id}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderCell(key, p) {
    switch (key) {
      case "name": {
        const m = matches?.[p.id];
        const link = (
          <Link href={`/v2/patients/${p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(`/v2/patients/${p.id}`); }}>
            {p.name}
          </Link>
        );
        // While searching, a second line says where the words were found.
        return m?.where ? (
          <div className="at-stack-02">
            {link}
            <p className="at-helper">{m.where}: {m.snippet}</p>
          </div>
        ) : link;
      }
      case "flag": {
        const flag = flagOf(p);
        return <StatusLabel text={flag} />;
      }
      case "stage":
        return stageOf(p).label;
      case "nights":
        return p.therapy ? `${p.therapy.compliancePct}%` : "—";
      case "next":
        return nextOf(p)?.text ?? "—";
      case "doctor":
        return p.referringDoctor;
      default:
        return null;
    }
  }

  const selectedIndex = FILTERS.findIndex((f) => f.id === filter);

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-page-head">
          <div className="at-stack-02">
            <h1 className="at-page-title">Patients</h1>
            <p className="at-body">{clinic.name} · {clinicPatients.length} patients</p>
          </div>
        </div>
      </Column>

      <Column sm={4} md={8} lg={16}>
        <div className="at-stack-05">
          <ContentSwitcher
            size="lg"
            selectedIndex={selectedIndex}
            onChange={({ index }) => { setFilter(FILTERS[index].id); setPage(1); }}
          >
            {FILTERS.map((f) => (
              <Switch key={f.id} name={f.id} text={`${f.label} (${clinicPatients.filter(f.test).length})`} />
            ))}
          </ContentSwitcher>

          <DataTable rows={rows} headers={columns} isSortable size="lg">
            {({ rows: tableRows, headers, getTableProps, getHeaderProps, getRowProps, getToolbarProps, getTableContainerProps }) => (
              <TableContainer {...getTableContainerProps()}>
                <TableToolbar {...getToolbarProps()} aria-label="Patient list tools">
                  <TableToolbarContent>
                    <TableToolbarSearch
                      persistent
                      placeholder="Search anything: name, ID, doctor, a word from a note"
                      onChange={(e) => { setQuery(e?.target?.value ?? ""); setPage(1); }}
                    />
                    {manyDoctors && (
                      <div className="at-filter">
                      <Dropdown
                        id="doctor-filter"
                        type="inline"
                        size="lg"
                        titleText="Referred by"
                        hideLabel
                        label="Referred by"
                        items={[ALL_DOCTORS, ...doctors]}
                        itemToString={(d) => (d === user.name ? `Me (${d})` : d ?? "")}
                        selectedItem={doctor}
                        onChange={({ selectedItem }) => pickDoctor(selectedItem)}
                      />
                      </div>
                    )}
                    <Button
                      kind="ghost"
                      renderIcon={Filter}
                      aria-expanded={filtersOpen}
                      aria-controls="patient-filters"
                      onClick={() => setFiltersOpen((o) => !o)}
                    >
                      {activeDates.length ? `Filters (${activeDates.length})` : "Filters"}
                    </Button>
                    <Button kind="primary" renderIcon={Download} onClick={exportCsv}>Export list</Button>
                  </TableToolbarContent>
                </TableToolbar>
                {filtersOpen && (
                  <Layer>
                    <div id="patient-filters" className="at-filters-panel">
                      {DATE_FILTERS.map((f) => (
                        <DatePicker
                          key={f.id}
                          datePickerType="range"
                          dateFormat="j M Y"
                          maxDate={TODAY}
                          value={dates[f.id].map(toLocal)}
                          onChange={(d) => { if (d.length === 2) setDate(f.id, d.map(toIso)); }}
                        >
                          <DatePickerInput id={`${f.id}-from`} labelText={`${f.label} from`} placeholder="1 Nov 2026" size="md" />
                          <DatePickerInput id={`${f.id}-to`} labelText="To" placeholder="30 Nov 2026" size="md" />
                        </DatePicker>
                      ))}
                      <Button kind="ghost" size="md" disabled={!activeDates.length} onClick={() => { setDates(NO_DATES); setPage(1); }}>
                        Clear filters
                      </Button>
                    </div>
                  </Layer>
                )}
                {activeDates.length > 0 && (
                  <div className="at-filters-tags">
                    {activeDates.map((f) => (
                      <DismissibleTag
                        key={f.id}
                        type="gray"
                        text={`${f.label} ${formatShortDate(dates[f.id][0])} – ${formatShortDate(dates[f.id][1])}`}
                        title={`Clear ${f.label.toLowerCase()} dates`}
                        onClose={() => setDate(f.id, [null, null])}
                      />
                    ))}
                  </div>
                )}
                <Table {...getTableProps()} className="at-fixed-cols">
                  <colgroup>
                    {headers.map((h) => (
                      <col key={h.key} style={{ width: `${(manyDoctors ? WIDTHS_WITH_DOCTOR : WIDTHS)[h.key]}%` }} />
                    ))}
                  </colgroup>
                  <TableHead>
                    <TableRow>
                      {headers.map((header) => {
                        const { key, ...props } = getHeaderProps({ header });
                        return <TableHeader key={key} {...props}>{header.header}</TableHeader>;
                      })}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tableRows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={headers.length}>No patients match.</TableCell>
                      </TableRow>
                    )}
                    {tableRows.slice((page - 1) * pageSize, page * pageSize).map((row) => {
                      const patient = byId[row.id];
                      if (!patient) return null;
                      const { key, ...props } = getRowProps({ row });
                      return (
                        <TableRow key={key} {...props} className="at-row-link" onClick={() => router.push(`/v2/patients/${row.id}`)}>
                          {row.cells.map((cell) => (
                            <TableCell key={cell.id}>{renderCell(cell.info.header, patient)}</TableCell>
                          ))}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  pageSizes={[25, 50, 100]}
                  totalItems={visible.length}
                  itemsPerPageText="Patients per page"
                  onChange={({ page: nextPage, pageSize: nextSize }) => { setPage(nextPage); setPageSize(nextSize); }}
                />
              </TableContainer>
            )}
          </DataTable>

          <p className="at-helper">
            Usage goal: 4 hours or more of CPAP use on at least 70% of the last 30 nights, measured by the machine.
          </p>
        </div>
      </Column>
    </Grid>
  );
}
