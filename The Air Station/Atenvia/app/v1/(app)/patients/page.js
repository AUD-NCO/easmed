"use client";

// V1 patient list, after the earlier screen direction (filters above a table, one row per patient),
// with doctors' feedback applied:
//   - "Only my patients" on by default and remembered, so a specialist doesn't filter every visit (Dr Riane).
//   - Search by name or patient ID only, not by device model (Dr Riane: hundreds share one model).
//   - A "Needs attention" column, so exceptions stand out (Dr Kugan).
// Carbon only: Grid/Column, Dropdown, Checkbox, DataTable (sorting, toolbar, search), Pagination, Link, OverflowMenu.

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  Column,
  DataTable,
  Dropdown,
  Grid,
  Link,
  OverflowMenu,
  OverflowMenuItem,
  Pagination,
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
  Checkbox,
} from "@carbon/react";
import clinics from "@/data/clinics.json";
import { useV1 } from "@/components/v1/Shell";
import { TODAY, formatDate } from "@/lib/format";
import { STAGES, attentionOf, stageOf } from "@/lib/v1";
import StatusLabel from "@/components/StatusLabel";

const MINE_KEY = "atenvia.v1.onlyMine";
const DATE_FILTERS = [
  { id: "any", label: "Any date", days: null },
  { id: "30", label: "Last 30 days", days: 30 },
  { id: "90", label: "Last 90 days", days: 90 },
  { id: "365", label: "Last 12 months", days: 365 },
];
const ALL = "All";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <V1Patients />
    </Suspense>
  );
}

function V1Patients() {
  const router = useRouter();
  const params = useSearchParams();
  const { patients, user } = useV1();
  const [onlyMine, setOnlyMine] = useState(true);
  const [dateF, setDateF] = useState(DATE_FILTERS[0]);
  const [stageF, setStageF] = useState(params.get("stage") || ALL);
  const [therapyF, setTherapyF] = useState(ALL);
  const [locationF, setLocationF] = useState(ALL);
  const [q, setQ] = useState(params.get("q") || "");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // The top bar search lands here with ?q=
  // A search from the top bar looks through everyone, not only the doctor's own patients.
  useEffect(() => { setQ(params.get("q") || ""); setPage(1); if (params.get("q")) setOnlyMine(false); }, [params]);

  // Remember "Only my patients" between visits.
  useEffect(() => {
    const saved = localStorage.getItem(MINE_KEY);
    if (saved !== null && !params.get("q")) setOnlyMine(saved === "1");
  }, []);
  const toggleMine = (v) => { setOnlyMine(v); localStorage.setItem(MINE_KEY, v ? "1" : "0"); setPage(1); };

  const clinicName = (id) => clinics.find((c) => c.id === id)?.name ?? "—";
  const locations = [ALL, ...new Set(patients.map((p) => clinicName(p.clinicId)))];

  const filtered = useMemo(
    () =>
      patients.filter((p) => {
        const needle = q.trim().toLowerCase();
        if (needle && !p.name.toLowerCase().includes(needle) && !p.id.includes(needle)) return false;
        if (onlyMine && p.referringDoctor !== user.name) return false;
        if (dateF.days && (TODAY - new Date(p.referredOn)) / 864e5 > dateF.days) return false;
        if (stageF !== ALL && stageOf(p) !== stageF) return false;
        if (therapyF !== ALL && (therapyF === "CPAP" ? !p.device : !!p.device)) return false;
        if (locationF !== ALL && clinicName(p.clinicId) !== locationF) return false;
        return true;
      }),
    [patients, q, onlyMine, user.name, dateF, stageF, therapyF, locationF]
  );

  const rows = filtered.map((p) => ({
    id: p.id,
    pid: p.id,
    name: p.name,
    stage: p.status === "trial" ? `PAP trial, day ${p.trialDay}` : stageOf(p),
    attention: attentionOf(p) || "",
    therapy: p.device ? "CPAP" : "—",
    created: p.referredOn,
    location: clinicName(p.clinicId),
  }));

  const headers = [
    { key: "pid", header: "Patient ID" },
    { key: "name", header: "Full name" },
    { key: "stage", header: "Stage" },
    { key: "attention", header: "Needs attention" },
    { key: "therapy", header: "Therapy" },
    { key: "created", header: "Date created" },
    { key: "location", header: "Referral location" },
  ];

  const open = (id, tab) => router.push(`/v1/patients/${id}${tab ? `?tab=${tab}` : ""}`);
  const filter = (id, label, items, value, set, toString) => (
    <div className="at-field">
      <Dropdown
        id={id}
        titleText={label}
        label={label}
        items={items}
        itemToString={toString || ((x) => x)}
        selectedItem={value}
        onChange={({ selectedItem }) => { set(selectedItem); setPage(1); }}
      />
    </div>
  );

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-stack-05">
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/v1/dashboard" onClick={(e) => { e.preventDefault(); router.push("/v1/dashboard"); }}>Dashboard</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>Patients</BreadcrumbItem>
          </Breadcrumb>
          <h1 className="at-page-title">Patients</h1>
        </div>
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section-sm">
        <div className="at-inline">
          {filter("f-date", "Date created", DATE_FILTERS, dateF, setDateF, (x) => x?.label ?? "")}
          {filter("f-stage", "Stage", [ALL, ...STAGES], stageF, setStageF)}
          {filter("f-therapy", "Therapy", [ALL, "CPAP", "None yet"], therapyF, setTherapyF)}
          {filter("f-location", "Referral location", locations, locationF, setLocationF)}
          <div className="at-field-text">
            <Checkbox id="only-mine" labelText="Only patients referred by me" checked={onlyMine} onChange={(_, { checked }) => toggleMine(checked)} />
          </div>
        </div>
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section-sm">
        <DataTable rows={rows} headers={headers} isSortable size="lg">
          {({ rows: tRows, headers: tHeaders, getHeaderProps, getRowProps, getTableProps, getToolbarProps }) => {
            const start = (page - 1) * pageSize;
            const pageRows = tRows.slice(start, start + pageSize);
            return (
              <TableContainer
                title={`${filtered.length} patient${filtered.length === 1 ? "" : "s"}`}
                description={onlyMine ? `Referred by ${user.name}` : "All patients at your clinics"}
              >
                <TableToolbar {...getToolbarProps()} aria-label="Patient list tools">
                  <TableToolbarContent>
                    <TableToolbarSearch
                      persistent
                      placeholder="Search by name or patient ID"
                      value={q}
                      onChange={(e) => { setQ(e?.target?.value ?? ""); setPage(1); }}
                    />
                  </TableToolbarContent>
                </TableToolbar>
                <Table {...getTableProps()}>
                  <TableHead>
                    <TableRow>
                      {tHeaders.map((h) => {
                        // getHeaderProps returns a key; React wants keys passed directly, not spread.
                        const { key, ...headerProps } = getHeaderProps({ header: h });
                        return <TableHeader key={key} {...headerProps}>{h.header}</TableHeader>;
                      })}
                      <TableHeader aria-label="Actions" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pageRows.length === 0 && (
                      <TableRow><TableCell colSpan={tHeaders.length + 1}>No patients match these filters.</TableCell></TableRow>
                    )}
                    {pageRows.map((row) => {
                      const { key, ...rowProps } = getRowProps({ row });
                      return (
                        <TableRow key={key} {...rowProps} className="at-row-link" onClick={() => open(row.id)}>
                          {row.cells.map((c) => {
                            const h = c.info.header;
                            let v = c.value;
                            if (h === "name") v = <Link href={`/v1/patients/${row.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); open(row.id); }}>{c.value}</Link>;
                            if (h === "attention") v = c.value ? <StatusLabel text={c.value} /> : null;
                            if (h === "created") v = formatDate(c.value);
                            return <TableCell key={c.id}>{v}</TableCell>;
                          })}
                          <TableCell className="cds--table-column-menu" onClick={(e) => e.stopPropagation()}>
                            <OverflowMenu size="sm" flipped align="left" iconDescription="Actions" aria-label={`Actions for ${row.cells[1].value}`}>
                              <OverflowMenuItem itemText="Open patient card" onClick={() => open(row.id, "card")} />
                              <OverflowMenuItem itemText="Open sleep report" onClick={() => open(row.id, "sleep")} />
                              <OverflowMenuItem itemText="Open CPAP report" onClick={() => open(row.id, "cpap")} />
                              <OverflowMenuItem itemText="Open clinical notes" onClick={() => open(row.id, "notes")} />
                            </OverflowMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  pageSizes={[10, 25, 50]}
                  totalItems={tRows.length}
                  itemsPerPageText="Patients per page"
                  onChange={({ page: pg, pageSize: ps }) => { setPage(pg); setPageSize(ps); }}
                />
              </TableContainer>
            );
          }}
        </DataTable>
      </Column>
    </Grid>
  );
}
