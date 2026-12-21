"use client";

// Machines: The Air Station's CPAP fleet. The Air Station team only.
// Every machine in one list, wherever it is: with a patient, on a trial loan, waiting to be
// collected from someone who stopped, in stock, being cleaned, or out for service.
// "Needs attention" says what to do next, so the list works as a to-do:
//   - no data for 3 days or more (machine unplugged, modem off, or not used)
//   - collect it (patient stopped using CPAP)
//   - service overdue or due within 30 days
// Spare machines can be given to a patient due for a trial (sleep test booked), which starts their trial.
//
// Carbon only: Grid/Column, ContentSwitcher, DataTable (sorting, toolbar, search), Dropdown,
// Pagination, Link, OverflowMenu, Modal. The at-* classes come from app/carbon.scss.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Column,
  ContentSwitcher,
  DataTable,
  Dropdown,
  Grid,
  Link,
  Modal,
  OverflowMenu,
  OverflowMenuItem,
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
  InlineNotification,
} from "@carbon/react";
import { Download } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import clinics from "@/data/clinics.json";
import { TODAY, formatDate, timeAgo } from "@/lib/format";
import { inClinic } from "@/lib/session";
import StatusLabel from "@/components/StatusLabel";

const ALL_MODELS = "All models";
const isoToday = TODAY.toISOString().slice(0, 10);
const daysUntil = (iso) => (iso ? Math.round((new Date(iso) - TODAY) / 864e5) : null);
const assigned = (m) => !!m.patient;

// What to do next with a machine, most urgent first. null when nothing.
function attentionOf(m) {
  if (m.status === "To collect") return { order: 0, text: `Collect: not used for ${m.daysWithoutData} days` };
  if (assigned(m) && m.daysWithoutData >= 3) return { order: 1, text: `No data for ${m.daysWithoutData} days` };
  const due = daysUntil(m.serviceDue);
  if (m.status !== "Being serviced" && due != null && due < 0) return { order: 2, text: "Service overdue" };
  if (m.status !== "Being serviced" && due != null && due <= 30) return { order: 3, text: `Service due in ${due} days` };
  return null;
}

const VIEWS = [
  { id: "all", label: "All", test: () => true },
  { id: "attention", label: "Needs attention", test: (m) => !!attentionOf(m) },
  { id: "patients", label: "On long-term CPAP", test: (m) => m.status === "With patient" },
  { id: "trial", label: "On trial loan", test: (m) => m.status === "On trial loan" },
  { id: "spare", label: "Spare", test: (m) => ["In stock", "Cleaning", "Being serviced"].includes(m.status) },
];

const HEADERS = [
  { key: "serial", header: "Serial number" },
  { key: "model", header: "Machine" },
  { key: "status", header: "Status" },
  { key: "patient", header: "Patient or clinic" },
  { key: "attention", header: "Needs attention" },
  { key: "lastData", header: "Last data" },
  { key: "serviceDue", header: "Next service" },
];

export default function MachinesView({ machines: initial, waiting, initialModel, initialView }) {
  const router = useRouter();
  const { isInternal, clinic } = useAppSession();
  const [machines, setMachines] = useState(initial);
  const [waitingList, setWaitingList] = useState(waiting);
  const [view, setView] = useState(VIEWS.some((v) => v.id === initialView) ? initialView : "all");
  const [model, setModel] = useState(initialModel || ALL_MODELS);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [assigning, setAssigning] = useState(null);
  const [done, setDone] = useState("");

  const here = useMemo(() => machines.filter((m) => inClinic(m, clinic)), [machines, clinic]);
  const models = [ALL_MODELS, ...new Set(here.map((m) => `${m.brand} ${m.model}`).sort())];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const v = VIEWS.find((x) => x.id === view);
    return here
      .filter(v.test)
      .filter((m) => model === ALL_MODELS || `${m.brand} ${m.model}` === model)
      .filter((m) => !q || [m.serial, m.model, m.brand, m.patient?.name, m.patient?.id].some((x) => (x || "").toLowerCase().includes(q)))
      .sort((a, b) => (attentionOf(a)?.order ?? 9) - (attentionOf(b)?.order ?? 9) || a.serial.localeCompare(b.serial));
  }, [here, view, model, query]);

  if (!isInternal) {
    return (
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <h1 className="at-page-title">Machines</h1>
          <p className="at-body">Only The Air Station team can see and manage machines.</p>
        </Column>
      </Grid>
    );
  }

  // From every machine, not just the visible ones: DataTable keeps last render's rows for a moment.
  const bySerial = Object.fromEntries(machines.map((m) => [m.serial, m]));
  const rows = visible.map((m) => ({
    id: m.serial,
    serial: m.serial,
    model: `${m.brand} ${m.model}`,
    status: m.status,
    patient: m.patient?.name ?? "",
    attention: attentionOf(m)?.order ?? 9,
    lastData: m.lastData ?? "",
    serviceDue: m.serviceDue ?? "",
  }));

  const update = (serial, changes, message) => {
    setMachines((all) => all.map((m) => (m.serial === serial ? { ...m, ...changes } : m)));
    setDone(message);
  };

  const counts = (v) => here.filter(v.test).length;

  function exportCsv() {
    const head = ["Serial number", "Machine", "Status", "Patient", "Patient ID", "Clinic", "Needs attention", "Last data", "Next service"];
    const lines = visible.map((m) => [
      m.serial, `${m.brand} ${m.model}`, m.status, m.patient?.name ?? "", m.patient?.id ?? "",
      clinics.find((c) => c.id === m.clinicId)?.name ?? "", attentionOf(m)?.text ?? "", m.lastData ?? "", m.serviceDue ?? "",
    ]);
    const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `atenvia-machines-${clinic.id}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }
  const withPatients = here.filter(assigned).length;
  const spare = here.filter((m) => m.status === "In stock").length;

  function cell(key, m) {
    switch (key) {
      case "serial":
        return m.serial;
      case "model":
        return `${m.brand} ${m.model}`;
      case "status":
        return m.status;
      case "patient":
        return m.patient ? (
          <Link href={`/v2/patients/${m.patient.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); router.push(`/v2/patients/${m.patient.id}`); }}>
            {m.patient.name}
          </Link>
        ) : (
          clinics.find((c) => c.id === m.clinicId)?.name ?? "—"
        );
      case "attention": {
        const a = attentionOf(m);
        return a ? <StatusLabel text={a.text} /> : null;
      }
      case "lastData":
        return m.lastData ? timeAgo(m.lastData) : "—";
      case "serviceDue":
        return formatDate(m.serviceDue);
      default:
        return null;
    }
  }

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-page-head">
          <div className="at-stack-02">
            <h1 className="at-page-title">Machines</h1>
            <p className="at-body">
              {clinic.name} · {here.length} machines · {withPatients} out with patients · {spare} ready to give out
            </p>
          </div>
          {waitingList.filter((p) => inClinic(p, clinic)).length > 0 && (
            <p className="at-helper">{waitingList.filter((p) => inClinic(p, clinic)).length} patients due for a trial machine (sleep test booked)</p>
          )}
        </div>
      </Column>

      <Column sm={4} md={8} lg={16}>
        <div className="at-stack-05">
          <ContentSwitcher size="lg" selectedIndex={VIEWS.findIndex((v) => v.id === view)} onChange={({ index }) => { setView(VIEWS[index].id); setPage(1); }}>
            {VIEWS.map((v) => <Switch key={v.id} name={v.id} text={`${v.label} (${counts(v)})`} />)}
          </ContentSwitcher>

          {done && <InlineNotification kind="success" lowContrast title={done} onClose={() => { setDone(""); return false; }} />}

          <DataTable rows={rows} headers={HEADERS} isSortable size="lg">
            {({ rows: tRows, headers, getTableProps, getHeaderProps, getRowProps, getToolbarProps }) => (
              <TableContainer>
                <TableToolbar {...getToolbarProps()} aria-label="Machine list tools">
                  <TableToolbarContent>
                    <TableToolbarSearch persistent placeholder="Search by serial number, model or patient" onChange={(e) => { setQuery(e?.target?.value ?? ""); setPage(1); }} />
                    <div className="at-filter">
                      <Dropdown
                      id="model-filter"
                      type="inline"
                      size="lg"
                      titleText="Model"
                      hideLabel
                      label="Model"
                      items={models}
                      selectedItem={model}
                      onChange={({ selectedItem }) => { setModel(selectedItem); setPage(1); }}
                    />
                    </div>
                    <Button kind="primary" renderIcon={Download} onClick={exportCsv}>Export list</Button>
                  </TableToolbarContent>
                </TableToolbar>
                <Table {...getTableProps()}>
                  <TableHead>
                    <TableRow>
                      {headers.map((h) => {
                        const { key, ...props } = getHeaderProps({ header: h });
                        return <TableHeader key={key} {...props}>{h.header}</TableHeader>;
                      })}
                      <TableHeader aria-label="Actions" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {tRows.length === 0 && (
                      <TableRow><TableCell colSpan={headers.length + 1}>No machines match.</TableCell></TableRow>
                    )}
                    {tRows.slice((page - 1) * pageSize, page * pageSize).map((row) => {
                      const { key, ...props } = getRowProps({ row });
                      const m = bySerial[row.id];
                      if (!m) return null;
                      return (
                        <TableRow key={key} {...props}>
                          {row.cells.map((c) => <TableCell key={c.id}>{cell(c.info.header, m)}</TableCell>)}
                          <TableCell className="cds--table-column-menu">
                            <OverflowMenu size="sm" flipped align="left" iconDescription="Actions" aria-label={`Actions for ${m.serial}`}>
                              {m.patient && <OverflowMenuItem itemText="Open patient" onClick={() => router.push(`/v2/patients/${m.patient.id}`)} />}
                              {m.status === "In stock" && <OverflowMenuItem itemText="Give to a patient" onClick={() => setAssigning(m)} />}
                              {m.status === "To collect" && (
                                <OverflowMenuItem itemText="Mark as collected" onClick={() => update(m.serial, { status: "Cleaning", patient: null, since: isoToday, lastData: null, daysWithoutData: null }, `${m.serial} collected from ${m.patient.name}. Now cleaning.`)} />
                              )}
                              {m.status === "Cleaning" && (
                                <OverflowMenuItem itemText="Mark as ready" onClick={() => update(m.serial, { status: "In stock", since: isoToday }, `${m.serial} is clean and ready to give out.`)} />
                              )}
                              {m.status === "Being serviced" ? (
                                <OverflowMenuItem itemText="Back from service" onClick={() => update(m.serial, { status: "In stock", since: isoToday, serviceDue: new Date(TODAY.getTime() + 365 * 864e5).toISOString().slice(0, 10) }, `${m.serial} is back from service and in stock.`)} />
                              ) : !m.patient && (
                                <OverflowMenuItem itemText="Send for service" onClick={() => update(m.serial, { status: "Being serviced", since: isoToday }, `${m.serial} sent for service.`)} />
                              )}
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
                  pageSizes={[25, 50, 100]}
                  totalItems={tRows.length}
                  itemsPerPageText="Machines per page"
                  onChange={({ page: pg, pageSize: ps }) => { setPage(pg); setPageSize(ps); }}
                />
              </TableContainer>
            )}
          </DataTable>

          <p className="at-helper">
            Machines with patients and their last data come from AirView and prisma CLOUD. Spare machines, cleaning and service come from The Air Station&apos;s inventory.
          </p>
        </div>
      </Column>

      {assigning && (
        <AssignModal
          machine={assigning}
          patients={waitingList.filter((p) => p.clinicId === assigning.clinicId)}
          onClose={() => setAssigning(null)}
          onAssign={(p) => {
            update(assigning.serial, { status: "On trial loan", patient: { id: p.id, name: p.name, status: "trial" }, since: isoToday, lastData: null, daysWithoutData: 0 }, `${assigning.serial} given to ${p.name}. Their CPAP trial starts today.`);
            setWaitingList((w) => w.filter((x) => x.id !== p.id));
            setAssigning(null);
          }}
        />
      )}
    </Grid>
  );
}

function AssignModal({ machine, patients, onClose, onAssign }) {
  const [patient, setPatient] = useState(null);
  const clinicName = clinics.find((c) => c.id === machine.clinicId)?.name;
  return (
    <Modal
      open
      size="sm"
      modalLabel={`${machine.brand} ${machine.model} · ${machine.serial}`}
      modalHeading="Give to a patient"
      primaryButtonText="Start trial"
      secondaryButtonText="Cancel"
      primaryButtonDisabled={!patient}
      onRequestClose={onClose}
      onRequestSubmit={() => patient && onAssign(patient)}
    >
      <div className="at-stack-05">
        <p className="at-body">The machine goes out on a 30-day trial loan. Its data starts showing on the patient&apos;s page from the first night.</p>
        {patients.length ? (
          <Dropdown
            id="assign-patient"
            titleText={`Patients due for a trial at ${clinicName}`}
            helperText="Their sleep test is booked"
            label="Choose a patient"
            items={patients}
            itemToString={(p) => (p ? `${p.name} · ID ${p.id}` : "")}
            selectedItem={patient}
            onChange={({ selectedItem }) => setPatient(selectedItem)}
          />
        ) : (
          <p className="at-body">No one at {clinicName} is due for a trial machine.</p>
        )}
      </div>
    </Modal>
  );
}
