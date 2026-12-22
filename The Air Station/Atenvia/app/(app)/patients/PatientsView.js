"use client";

// Patient list. Four tabs, the same groups and order as the dashboard cards (22 Dec dashboard
// review): Screening, Sleep study, Therapy and All. Each tab has its own columns (lib/pathway.js);
// "Stage" uses the CRM's stage names, so the list says where a patient is, not what to do.
// Carbon's standard table: size lg, Carbon's own 14 px cell text so the table, toolbar, content
// switcher and pagination share one height (48 px) and one text size, every row one line.
// Usage has an (i) that explains how it's worked out, shown on hover.
//
// More filters (22 Dec review: Pam and the team look patients up by when they were referred or
// started CPAP), as Carbon's data table filter: "Filters", right of the four tabs, opens a flyout with the
// date ranges, Reset and Apply; each filter in use shows as a tag above the table that clears it. Where the doctor saw the patient is the
// clinic switch in the top bar.
//
// Carbon only: Grid/Column, ContentSwitcher, DataTable (sorting, toolbar, search), Dropdown (inline),
// DatePicker (range) in a Popover flyout with a ButtonSet, DismissibleTag, IconButton (tooltip),
// Pagination, Link, Button.
// The at-* classes come from app/carbon.scss (Carbon tokens).

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ButtonSet,
  Column,
  ContentSwitcher,
  DataTable,
  DatePicker,
  DatePickerInput,
  DismissibleTag,
  Grid,
  Dropdown,
  IconButton,
  Link,
  Pagination,
  Popover,
  PopoverContent,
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
import { Download, Filter, Information } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatShortDate } from "@/lib/format";
import { GROUPS, columnsOf, groupOf, stageOrder } from "@/lib/pathway";
import { inClinic } from "@/lib/session";
import { MIN_QUERY, matchPatient } from "@/lib/search";
import PathwayCell from "@/components/PathwayCell";

const ALL_DOCTORS = "All referring doctors";

// Same groups, names and order as the dashboard cards.
const FILTERS = [
  ...GROUPS.map((g) => ({ id: g.id, label: g.label, test: (p) => groupOf(p) === g.id })),
  { id: "all", label: "All", test: () => true },
];

// Fixed column widths (%), so columns stay put when the tab changes the rows shown:
// the patient's name a little wider, the rest shared evenly.
const NAME_WIDTH = 24;

// Dates are calendar days ("2026-11-30"), read and written in local time so they never shift a day.
const toLocal = (iso) => (iso ? new Date(`${iso}T00:00:00`) : null);
const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const startedOn = (p) => (p.journey[3].done ? p.journey[3].date : null);
const inRange = (d, [from, to]) => !!d && (!from || d >= from) && (!to || d <= to);
// The date filters: what each one reads from a patient, how its tag reads, and the tabs it applies
// to (no one in Screening or Sleep study has started CPAP).
const DATE_FILTERS = [
  { id: "referred", label: "Referred", of: (p) => p.referredOn, tabs: ["screening", "sleep_study", "therapy", "all"] },
  { id: "started", label: "Started CPAP", of: startedOn, tabs: ["therapy", "all"] },
];
const NO_DATES = { referred: [null, null], started: [null, null] };

export default function PatientsView({ patients: all, initialFilter }) {
  const router = useRouter();
  const { clinic, isInternal } = useAppSession();
  const [filter, setFilter] = useState(FILTERS.some((f) => f.id === initialFilter) ? initialFilter : "all");
  const [query, setQuery] = useState("");
  const [doctor, setDoctor] = useState(ALL_DOCTORS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  // Carbon's data table filter: a flyout from the toolbar's Filters button. Choices wait in a draft
  // until Apply; applied filters show as tags above the table.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dates, setDates] = useState(NO_DATES); // applied
  const [draft, setDraft] = useState(NO_DATES);
  const filterRef = useRef(null);
  const tabFilters = DATE_FILTERS.filter((f) => f.tabs.includes(filter));
  const activeDates = tabFilters.filter((f) => dates[f.id][0] || dates[f.id][1]);
  const openFilters = () => { setDraft(dates); setFiltersOpen(true); };
  const applyFilters = (next) => { setDates(next); setDraft(next); setFiltersOpen(false); setPage(1); };
  const clearDate = (id) => applyFilters({ ...dates, [id]: [null, null] });

  // Close on a click outside the flyout (the calendar opens outside it, so it counts as inside) or Esc.
  useEffect(() => {
    if (!filtersOpen) return;
    const calendarOpen = () => !!document.querySelector(".flatpickr-calendar.open");
    const onDown = (e) => {
      if (!filterRef.current?.contains(e.target) && !e.target.closest?.(".flatpickr-calendar")) setFiltersOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape" && !calendarOpen()) setFiltersOpen(false); };
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown, true); document.removeEventListener("keydown", onKey); };
  }, [filtersOpen]);

  const clinicPatients = useMemo(() => all.filter((p) => inClinic(p, clinic)), [all, clinic]);
  // Looked up from every patient, not just this clinic's: when the clinic changes, Carbon's DataTable
  // still holds the previous rows for one render, and those must still resolve.
  const byId = useMemo(() => Object.fromEntries(all.map((p) => [String(p.id), p])), [all]);

  // A doctor sees every patient at the clinic, with who referred them in a column (22 Dec: no
  // "Referred by" filter for a doctor). The Air Station team can still filter by doctor.
  const doctors = useMemo(() => [...new Set(clinicPatients.map((p) => p.referringDoctor))].sort(), [clinicPatients]);
  const doctorFilter = isInternal && doctors.length > 1;
  const pickDoctor = (d) => { setDoctor(d); setPage(1); };
  const columns = columnsOf(filter);
  const colWidth = (key) => (key === "name" ? NAME_WIDTH : (100 - NAME_WIDTH) / (columns.length - 1));

  // Visible patients in journey order (stage), then by name.
  // While searching, best matches first, each with where it matched (see lib/search.js).
  const matches = useMemo(() => {
    if (query.trim().length < MIN_QUERY) return null;
    return Object.fromEntries(clinicPatients.map((p) => [p.id, matchPatient(p, query)]).filter(([, m]) => m));
  }, [clinicPatients, query]);

  // Patients that pass "Referred by" and search. Each tab, and its count, then adds its group and
  // the date filters that apply to it, so every count matches the rows its tab shows.
  const shown = useMemo(() => clinicPatients
    .filter((p) => doctor === ALL_DOCTORS || p.referringDoctor === doctor)
    .filter((p) => !matches || matches[p.id]),
  [clinicPatients, matches, doctor]);
  // A tab's patients: its group, with the date filters that apply to that tab.
  const inTab = (tabId, p) =>
    FILTERS.find((x) => x.id === tabId).test(p) &&
    DATE_FILTERS.every((f) => !f.tabs.includes(tabId) || (!dates[f.id][0] && !dates[f.id][1]) || inRange(f.of(p), dates[f.id]));

  const visible = useMemo(() => shown
    .filter((p) => inTab(filter, p))
    .sort((a, b) =>
      (matches ? matches[b.id].score - matches[a.id].score : 0) ||
      stageOrder(a) - stageOrder(b) || a.name.localeCompare(b.name)),
  [shown, filter, matches, dates]); // eslint-disable-line react-hooks/exhaustive-deps

  // DataTable sorts on these plain values; cells are drawn from the patient record.
  const rows = visible.map((p) => ({ id: p.id, ...Object.fromEntries(columns.map((c) => [c.key, c.sort(p)])) }));

  function exportCsv() {
    const head = ["ID", ...columns.map((c) => c.header)];
    const lines = visible.map((p) => [p.id, ...columns.map((c) => c.text(p))]);
    const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `atenvia-patients-${clinic.id}-${filter}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderCell(key, p) {
    if (key !== "name") { const c = columns.find((x) => x.key === key); return c ? <PathwayCell column={c} p={p} /> : null; }
    const m = matches?.[p.id];
    const link = (
      <Link href={`/patients/${p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(`/patients/${p.id}`); }}>
        {p.name}
      </Link>
    );
    // While searching, a second line says where the words were found (one line, cut with …).
    return m?.where ? (
      <div className="at-stack-02 at-cell-two-line">
        {link}
        <p className="at-helper at-one-line" title={`${m.where}: ${m.snippet}`}>{m.where}: {m.snippet}</p>
      </div>
    ) : link;
  }

  // A column with an explanation (Usage): the (i) shows it on hover. Not sortable, so the
  // explanation's button isn't inside the sort button.
  const infoOf = (key) => columns.find((c) => c.key === key)?.info;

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
          {/* The four tabs, with Filters beside them on the right */}
          <div className="at-tabs-row">
            <ContentSwitcher
              size="lg"
              selectedIndex={selectedIndex}
              onChange={({ index }) => { setFilter(FILTERS[index].id); setPage(1); }}
            >
              {FILTERS.map((f) => (
                <Switch key={f.id} name={f.id} text={`${f.label} (${shown.filter((p) => inTab(f.id, p)).length})`} />
              ))}
            </ContentSwitcher>
            <div ref={filterRef}>
              <Popover open={filtersOpen} isTabTip align="bottom-end">
                <Button
                  kind="tertiary"
                  renderIcon={Filter}
                  aria-expanded={filtersOpen}
                  aria-controls="patient-filters"
                  onClick={() => (filtersOpen ? setFiltersOpen(false) : openFilters())}
                >
                  {activeDates.length ? `Filters (${activeDates.length})` : "Filters"}
                </Button>
                <PopoverContent id="patient-filters" className="at-filter-flyout">
                  <div className="at-filter-flyout-body">
                    {tabFilters.map((f) => (
                      <DatePicker
                        key={f.id}
                        datePickerType="range"
                        dateFormat="d/m/Y"
                        maxDate={TODAY}
                        value={draft[f.id].map(toLocal)}
                        onChange={(d) => setDraft((x) => ({ ...x, [f.id]: [d[0] ? toIso(d[0]) : null, d[1] ? toIso(d[1]) : null] }))}
                      >
                        <DatePickerInput id={`${f.id}-from`} labelText={`${f.label} from`} placeholder="dd/mm/yyyy" size="md" />
                        <DatePickerInput id={`${f.id}-to`} labelText="To" placeholder="dd/mm/yyyy" size="md" />
                      </DatePicker>
                    ))}
                  </div>
                  <ButtonSet>
                    <Button kind="secondary" onClick={() => applyFilters(NO_DATES)}>Reset</Button>
                    <Button kind="primary" onClick={() => applyFilters(draft)}>Apply</Button>
                  </ButtonSet>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <DataTable key={filter} rows={rows} headers={columns.map(({ key, header }) => ({ key, header }))} isSortable size="lg">
            {({ rows: tableRows, headers, getTableProps, getHeaderProps, getRowProps, getToolbarProps, getTableContainerProps }) => (
              <TableContainer {...getTableContainerProps()}>
                <TableToolbar {...getToolbarProps()} aria-label="Patient list tools">
                  <TableToolbarContent>
                    <TableToolbarSearch
                      persistent
                      placeholder="Search anything: name, ID, doctor, a word from a note"
                      onChange={(e) => { setQuery(e?.target?.value ?? ""); setPage(1); }}
                    />
                    {doctorFilter && (
                      <div className="at-filter">
                      <Dropdown
                        id="doctor-filter"
                        type="inline"
                        size="lg"
                        titleText="Referred by"
                        hideLabel
                        label="Referred by"
                        items={[ALL_DOCTORS, ...doctors]}
                        itemToString={(d) => d ?? ""}
                        selectedItem={doctor}
                        onChange={({ selectedItem }) => pickDoctor(selectedItem)}
                      />
                      </div>
                    )}
                    <Button kind="primary" renderIcon={Download} onClick={exportCsv}>Export list</Button>
                  </TableToolbarContent>
                </TableToolbar>
                {activeDates.length > 0 && (
                  <div className="at-filters-tags">
                    {activeDates.map((f) => (
                      <DismissibleTag
                        key={f.id}
                        type="gray"
                        text={`${f.label} ${formatShortDate(dates[f.id][0])} – ${formatShortDate(dates[f.id][1])}`}
                        title={`Clear ${f.label.toLowerCase()} dates`}
                        onClose={() => clearDate(f.id)}
                      />
                    ))}
                    <Link href="#" onClick={(e) => { e.preventDefault(); applyFilters(NO_DATES); }}>Clear filters</Link>
                  </div>
                )}
                <Table {...getTableProps()} className="at-fixed-cols">
                  <colgroup>
                    {headers.map((h) => (
                      <col key={h.key} style={{ width: `${colWidth(h.key)}%` }} />
                    ))}
                  </colgroup>
                  <TableHead>
                    <TableRow>
                      {headers.map((header) => {
                        const info = infoOf(header.key);
                        const { key, ...props } = getHeaderProps({ header, isSortable: !info });
                        return (
                          <TableHeader key={key} {...props}>
                            {info ? (
                              <span className="at-th-info">
                                {header.header}
                                <IconButton kind="ghost" size="sm" align="bottom" label={info}>
                                  <Information />
                                </IconButton>
                              </span>
                            ) : header.header}
                          </TableHeader>
                        );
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
                        <TableRow key={key} {...props} className="at-row-link" onClick={() => router.push(`/patients/${row.id}`)}>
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
            Usage goal: 4 hours or more of CPAP use on at least 70% of the last 30 nights (21 of 30), measured by the machine.
          </p>
        </div>
      </Column>
    </Grid>
  );
}
