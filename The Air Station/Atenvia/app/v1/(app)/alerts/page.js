"use client";

// V1 priority alerts: every active alert, most severe first. Opened from the dashboard banner
// and from Notifications. Each row opens the patient.
// Carbon only: Grid/Column, Breadcrumb, Dropdown, Table parts, Link, OverflowMenu.

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  Column,
  Dropdown,
  Grid,
  Link,
  OverflowMenu,
  OverflowMenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@carbon/react";
import { useV1 } from "@/components/v1/Shell";
import { timeAgo } from "@/lib/format";
import StatusLabel from "@/components/StatusLabel";

const FILTERS = ["All alerts", "Critical", "Warning", "Information"];

export default function V1Alerts() {
  const router = useRouter();
  const { alerts, markRead } = useV1();
  const [filter, setFilter] = useState(FILTERS[0]);
  const shown = alerts.filter((a) => filter === FILTERS[0] || a.severity === filter);
  const open = (a) => { markRead([a.id]); router.push(`/v1/patients/${a.p.id}?tab=${a.type === "Sleep test not booked" ? "card" : "cpap"}`); };

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-stack-05">
          <Breadcrumb noTrailingSlash>
            <BreadcrumbItem href="/v1/dashboard" onClick={(e) => { e.preventDefault(); router.push("/v1/dashboard"); }}>Dashboard</BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>Priority alerts</BreadcrumbItem>
          </Breadcrumb>
          <div className="at-row">
            <div className="at-stack-02">
              <h1 className="at-page-title">Priority alerts</h1>
              <p className="at-body">{alerts.length} active alerts, most severe first</p>
            </div>
            <div className="at-field">
              <Dropdown id="alert-filter" titleText="Show" hideLabel label="Show" items={FILTERS} selectedItem={filter} onChange={({ selectedItem }) => setFilter(selectedItem)} />
            </div>
          </div>
        </div>
      </Column>

      <Column sm={4} md={8} lg={16} className="at-section-sm">
        <TableContainer>
          <Table size="lg">
            <TableHead>
              <TableRow>
                {["Severity", "Patient", "Alert", "Detail", "When"].map((h) => <TableHeader key={h}>{h}</TableHeader>)}
                <TableHeader aria-label="Actions" />
              </TableRow>
            </TableHead>
            <TableBody>
              {shown.length === 0 && <TableRow><TableCell colSpan={6}>No alerts.</TableCell></TableRow>}
              {shown.map((a) => (
                <TableRow key={a.id} className="at-row-link" onClick={() => open(a)}>
                  <TableCell><StatusLabel text={a.severity} /></TableCell>
                  <TableCell>
                    <Link href={`/v1/patients/${a.p.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); open(a); }}>{a.p.name}</Link>
                  </TableCell>
                  <TableCell>{a.type}</TableCell>
                  <TableCell>{a.detail}</TableCell>
                  <TableCell>{timeAgo(a.at)}</TableCell>
                  <TableCell className="cds--table-column-menu" onClick={(e) => e.stopPropagation()}>
                    <OverflowMenu size="sm" flipped align="left" iconDescription="Actions" aria-label={`Actions for ${a.type}, ${a.p.name}`}>
                      <OverflowMenuItem itemText="Open patient" onClick={() => open(a)} />
                      <OverflowMenuItem itemText="Mark as read" onClick={() => markRead([a.id])} />
                    </OverflowMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Column>
    </Grid>
  );
}
