"use client";

// Doctors on the panel. The Air Station team only (Dec 2026 call): who the doctors are, how many of
// their patients need attention, and what each can see. Registering a doctor and changing their
// access happens here, not in Settings.
//
// Carbon only: Grid/Column, DataTable (sorting, toolbar, search), Button, Modal, TextInput,
// RadioButtonGroup, Checkbox, OverflowMenu. The at-* classes come from app/carbon.scss.

import { useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  CheckboxGroup,
  Column,
  DataTable,
  Grid,
  Modal,
  OverflowMenu,
  OverflowMenuItem,
  RadioButton,
  RadioButtonGroup,
  Stack,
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
  TextInput,
} from "@carbon/react";
import { Add } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import clinics from "@/data/clinics.json";
import doctorsData from "@/data/doctors.json";
import { formatDate, timeAgo } from "@/lib/format";
import StatusLabel from "@/components/StatusLabel";

const ACCESS = {
  own: "Patients they refer",
  clinic: "All patients at their clinics",
};
const EMPTY = { name: "", email: "", phone: "", specialty: "", clinicIds: [], access: "own", canWriteNotes: true };

export default function DoctorsView({ counts }) {
  const { isInternal, clinic } = useAppSession();
  const [doctors, setDoctors] = useState(doctorsData);
  const [editing, setEditing] = useState(null); // null, or a doctor (new ones have no id)
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return doctors
      .filter((d) => clinic.id === "all" || d.clinicIds.includes(clinic.id))
      .filter((d) => !q || [d.name, d.specialty, d.email].some((x) => x.toLowerCase().includes(q)))
      .map((d) => {
        const mine = counts.filter((c) => c.doctor === d.name && (clinic.id === "all" || c.clinicId === clinic.id));
        return {
          id: d.id,
          name: d.name,
          specialty: d.specialty,
          clinics: d.clinicIds.map((id) => clinics.find((c) => c.id === id)?.name).join(", "),
          access: ACCESS[d.access],
          patients: mine.length,
          attention: mine.filter((c) => c.attention).length,
          status: d.status,
          lastLogin: d.lastLogin ?? "",
        };
      });
  }, [doctors, query, clinic.id, counts]);

  if (!isInternal) {
    return (
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <h1 className="at-page-title">Doctors</h1>
          <p className="at-body">Only The Air Station team can see and manage doctors.</p>
        </Column>
      </Grid>
    );
  }

  const headers = [
    { key: "name", header: "Doctor" },
    { key: "specialty", header: "Specialty" },
    { key: "clinics", header: "Clinics" },
    { key: "access", header: "Can see" },
    { key: "patients", header: "Patients" },
    { key: "attention", header: "Need attention" },
    { key: "status", header: "Status" },
    { key: "lastLogin", header: "Last log-in" },
  ];

  function save(d) {
    setDoctors((all) =>
      d.id
        ? all.map((x) => (x.id === d.id ? d : x))
        : [...all, { ...d, id: `d${all.length + 1}-${Date.now()}`, status: "Invited", lastLogin: null }]
    );
    setEditing(null);
  }

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-page-head">
          <div className="at-stack-02">
            <h1 className="at-page-title">Doctors</h1>
            <p className="at-body">{clinic.name} · {rows.length} doctors</p>
          </div>
        </div>
      </Column>

      <Column sm={4} md={8} lg={16}>
        <DataTable rows={rows} headers={headers} isSortable size="lg">
          {({ rows: tRows, headers: tHeaders, getTableProps, getHeaderProps, getRowProps, getToolbarProps }) => (
            <TableContainer>
              <TableToolbar {...getToolbarProps()} aria-label="Doctor list tools">
                <TableToolbarContent>
                  <TableToolbarSearch persistent placeholder="Search by name, specialty or email" onChange={(e) => setQuery(e?.target?.value ?? "")} />
                  <Button kind="primary" renderIcon={Add} onClick={() => setEditing({ ...EMPTY, clinicIds: clinic.id === "all" ? [] : [clinic.id] })}>
                    Register a doctor
                  </Button>
                </TableToolbarContent>
              </TableToolbar>
              <Table {...getTableProps()}>
                <TableHead>
                  <TableRow>
                    {tHeaders.map((h) => {
                      const { key, ...props } = getHeaderProps({ header: h });
                      return <TableHeader key={key} {...props}>{h.header}</TableHeader>;
                    })}
                    <TableHeader aria-label="Actions" />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tRows.length === 0 && (
                    <TableRow><TableCell colSpan={tHeaders.length + 1}>No doctors match.</TableCell></TableRow>
                  )}
                  {tRows.map((row) => {
                    const { key, ...props } = getRowProps({ row });
                    const d = doctors.find((x) => x.id === row.id);
                    if (!d) return null;
                    return (
                      <TableRow key={key} {...props} className="at-row-link" onClick={() => setEditing(d)}>
                        {row.cells.map((c) => {
                          const h = c.info.header;
                          let v = c.value;
                          if (h === "status") v = <StatusLabel text={c.value} />;
                          if (h === "attention") v = c.value || "—";
                          if (h === "lastLogin") v = c.value ? timeAgo(c.value) : "Never";
                          return <TableCell key={c.id}>{v}</TableCell>;
                        })}
                        <TableCell className="cds--table-column-menu" onClick={(e) => e.stopPropagation()}>
                          <OverflowMenu size="sm" flipped align="left" iconDescription="Actions" aria-label={`Actions for ${d.name}`}>
                            <OverflowMenuItem itemText="Change access" onClick={() => setEditing(d)} />
                            {d.status === "Invited" && <OverflowMenuItem itemText="Send the invite again" />}
                          </OverflowMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DataTable>
        <p className="at-helper at-section-sm">
          A doctor sees only the clinics ticked for them. “Patients they refer” is for specialists who see their own patients; “All patients at their clinics” suits a clinic lead.
        </p>
      </Column>

      {editing && <DoctorModal doctor={editing} onClose={() => setEditing(null)} onSave={save} />}
    </Grid>
  );
}

function DoctorModal({ doctor, onClose, onSave }) {
  const [d, setD] = useState(doctor);
  const [tried, setTried] = useState(false);
  const isNew = !doctor.id;
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.value }));
  const errors = {
    name: !d.name.trim() && "Enter the doctor's full name.",
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) && "Enter a work email, like name@clinic.sg.",
    clinics: d.clinicIds.length === 0 && "Choose at least one clinic.",
  };
  const ok = !Object.values(errors).some(Boolean);

  return (
    <Modal
      open
      size="md"
      modalHeading={isNew ? "Register a doctor" : `Access for ${doctor.name}`}
      modalLabel={isNew ? "We'll email them a link to set a password." : `${doctor.status}${doctor.lastLogin ? ` · last logged in ${formatDate(doctor.lastLogin)}` : ""}`}
      primaryButtonText={isNew ? "Send invite" : "Save changes"}
      secondaryButtonText="Cancel"
      onRequestClose={onClose}
      onRequestSubmit={() => { setTried(true); if (ok) onSave(d); }}
    >
      <Stack gap={6}>
        <TextInput id="doc-name" labelText="Full name" placeholder="Dr. Jane Tan" value={d.name} onChange={set("name")} invalid={tried && !!errors.name} invalidText={errors.name} />
        <div className="at-two">
          <TextInput id="doc-email" type="email" labelText="Work email" value={d.email} onChange={set("email")} invalid={tried && !!errors.email} invalidText={errors.email} />
          <TextInput id="doc-phone" type="tel" labelText="Mobile number (optional)" value={d.phone} onChange={set("phone")} />
        </div>
        <TextInput id="doc-specialty" labelText="Specialty (optional)" placeholder="ENT surgeon" value={d.specialty} onChange={set("specialty")} />
        <CheckboxGroup legendText="Clinics" invalid={tried && !!errors.clinics} invalidText={errors.clinics}>
          {clinics.map((c) => (
            <Checkbox
              key={c.id}
              id={`doc-clinic-${c.id}`}
              labelText={c.name}
              checked={d.clinicIds.includes(c.id)}
              onChange={(_, { checked }) => setD((x) => ({ ...x, clinicIds: checked ? [...x.clinicIds, c.id] : x.clinicIds.filter((id) => id !== c.id) }))}
            />
          ))}
        </CheckboxGroup>
        <RadioButtonGroup legendText="Can see" name="doc-access" orientation="vertical" valueSelected={d.access} onChange={(v) => setD((x) => ({ ...x, access: v }))}>
          <RadioButton id="doc-access-own" value="own" labelText={ACCESS.own} />
          <RadioButton id="doc-access-clinic" value="clinic" labelText={ACCESS.clinic} />
        </RadioButtonGroup>
        <Checkbox id="doc-notes" labelText="Can write notes" checked={d.canWriteNotes} onChange={(_, { checked }) => setD((x) => ({ ...x, canWriteNotes: checked }))} />
      </Stack>
    </Modal>
  );
}
