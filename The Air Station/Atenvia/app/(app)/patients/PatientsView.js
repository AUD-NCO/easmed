"use client";

// Patient list. Answers "where is each patient, and what's coming up?" at a glance.
// Carbon's standard table: size lg, five columns, Carbon's own 14 px cell text so the table, toolbar,
// content switcher and pagination share one height (48 px) and one text size, one short value per cell, every row one line.
// A grey tag always means the same thing: this patient needs attention.
//
// Carbon only: Grid/Column, ContentSwitcher, DataTable (sorting, toolbar, search), Dropdown (inline),
// Pagination, Tag, Link, Button. The at-* classes come from app/carbon.scss (Carbon tokens).

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Column,
  ContentSwitcher,
  DataTable,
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
  Tag,
} from "@carbon/react";
import { Download } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { TODAY, formatDate, formatShortDate } from "@/lib/format";
import { dueItems, flagOf, isLongTerm, isOverdue } from "@/lib/patient";


// Same groups, names and order as the dashboard tiles.
const ALL_DOCTORS = "All referring doctors";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "awaiting_study", label: "Waiting for sleep test", test: (p) => p.status === "awaiting_study" },
  { id: "trial", label: "On CPAP trial", test: (p) => p.status === "trial" },
  { id: "long_term", label: "On long-term CPAP", test: isLongTerm },
  { id: "attention", label: "Not compliant", test: (p) => p.status === "non_compliant" || p.status === "dropped_off" },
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
  if (p.status === "trial") return { order: 1, label: `Trial, day ${p.trialDay}` };
  return { order: 2, label: "Long-term" };
}

// The earliest dated item, as one line.
function nextOf(p) {
  if (p.status === "awaiting_study" && !p.studyBooking.booked) return { date: "", text: "Book sleep test" };
  const d = dueItems(p)[0];
  if (!d) return null;
  return { date: d.date, text: isOverdue(d.date) ? `${d.label}, overdue` : `${d.label}, ${new Date(d.date).getFullYear() === TODAY.getFullYear() ? formatShortDate(d.date) : formatDate(d.date)}` };
}

export default function PatientsView({ patients: all, initialFilter }) {
  const router = useRouter();
  const { clinic } = useAppSession();
  const [filter, setFilter] = useState(FILTERS.some((f) => f.id === initialFilter) ? initialFilter : "all");
  const [query, setQuery] = useState("");
  const [doctor, setDoctor] = useState(ALL_DOCTORS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const clinicPatients = useMemo(() => all.filter((p) => p.clinicId === clinic.id), [all, clinic.id]);
  const byId = useMemo(() => Object.fromEntries(clinicPatients.map((p) => [p.id, p])), [clinicPatients]);

  // "Referred by" and its filter only appear when the account covers more than one doctor
  // (hospitals, group clinics). A single GP never sees them.
  const doctors = useMemo(() => [...new Set(clinicPatients.map((p) => p.referringDoctor))].sort(), [clinicPatients]);
  const manyDoctors = doctors.length > 1;
  const columns = manyDoctors ? [...HEADERS, { key: "doctor", header: "Referred by" }] : HEADERS;

  // Visible patients: patients needing attention first, then by journey stage.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const f = FILTERS.find((x) => x.id === filter);
    return clinicPatients
      .filter(f.test)
      .filter((p) => doctor === ALL_DOCTORS || p.referringDoctor === doctor)
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.id.includes(q))
      .sort((a, b) => !!flagOf(b) - !!flagOf(a) || stageOf(a).order - stageOf(b).order || a.name.localeCompare(b.name));
  }, [clinicPatients, filter, query, doctor]);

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
      case "name":
        return (
          <Link href={`/patients/${p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(`/patients/${p.id}`); }}>
            {p.name}
          </Link>
        );
      case "flag": {
        const flag = flagOf(p);
        return flag ? <Tag type="gray">{flag}</Tag> : null;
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
                      placeholder="Search by name or patient ID"
                      onChange={(e) => { setQuery(e?.target?.value ?? ""); setPage(1); }}
                    />
                    {manyDoctors && (
                      <Dropdown
                        id="doctor-filter"
                        size="lg"
                        type="inline"
                        titleText="Referred by"
                        hideLabel
                        label="Referred by"
                        items={[ALL_DOCTORS, ...doctors]}
                        selectedItem={doctor}
                        onChange={({ selectedItem }) => { setDoctor(selectedItem); setPage(1); }}
                      />
                    )}
                    <Button kind="primary" renderIcon={Download} onClick={exportCsv}>Export list</Button>
                  </TableToolbarContent>
                </TableToolbar>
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
                      const { key, ...props } = getRowProps({ row });
                      return (
                        <TableRow key={key} {...props} className="at-row-link" onClick={() => router.push(`/patients/${row.id}`)}>
                          {row.cells.map((cell) => (
                            <TableCell key={cell.id}>{renderCell(cell.info.header, byId[row.id])}</TableCell>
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
            Compliant means 4 hours or more of CPAP use on at least 70% of nights.
          </p>
        </div>
      </Column>
    </Grid>
  );
}
