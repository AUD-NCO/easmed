"use client";

// Alerts, opened from the bell in the top bar. Each alert names the patient and opens them
// (Dr Riane: the alert panel with patient cards was clear; alerts must lead somewhere).
// Carbon only: Search, Dropdown, Button, Link, OverflowMenu; status via components/StatusLabel.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dropdown, Link, OverflowMenu, OverflowMenuItem, Search } from "@carbon/react";
import { ArrowRight, Close } from "@carbon/icons-react";
import { useAppSession } from "@/components/AppShell";
import { timeAgo } from "@/lib/format";
import { alertHref } from "@/lib/alerts";
import StatusLabel from "@/components/StatusLabel";

const FILTERS = ["All alerts", "Critical", "Warning", "Information"];

export default function AlertsPanel({ onClose }) {
  const router = useRouter();
  const { alerts, unread, markRead } = useAppSession();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState(FILTERS[0]);

  const needle = q.trim().toLowerCase();
  const shown = alerts.filter(
    (a) =>
      (filter === FILTERS[0] || a.severity === filter) &&
      (!needle || [a.p.name, a.p.id, a.type, a.detail].some((s) => s.toLowerCase().includes(needle)))
  );
  const open = (href, id) => { if (id) markRead([id]); onClose(); router.push(href); };

  return (
    <div className="at-notif">
      <div className="at-row">
        <div>
          <h2 className="at-heading">Alerts</h2>
          <p className="at-helper">{unread ? `${unread} new` : "No new alerts"}</p>
        </div>
        <Button kind="ghost" size="md" hasIconOnly renderIcon={Close} iconDescription="Close alerts" tooltipPosition="left" onClick={onClose} />
      </div>

      <Search id="alert-search" size="md" labelText="Search alerts" placeholder="Search by patient or alert" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="at-row">
        <div className="at-filter-sm"><Dropdown id="alert-filter" type="inline" size="md" titleText="Show" label="Show" items={FILTERS} selectedItem={filter} onChange={({ selectedItem }) => setFilter(selectedItem)} /></div>
        <Button kind="ghost" size="md" disabled={!unread} onClick={() => markRead(alerts.map((a) => a.id))}>Mark all as read</Button>
      </div>

      <ul className="at-notif-list">
        {shown.length === 0 && <li className="at-body">No alerts match.</li>}
        {shown.map((a) => (
          <li key={a.id} className="at-notif-item">
            <div className="at-row">
              <p className="at-heading">{a.unread ? `● ${a.type}` : a.type}</p>
              <OverflowMenu size="sm" flipped align="left" iconDescription="Actions" aria-label={`Actions for ${a.type}, ${a.p.name}`}>
                <OverflowMenuItem itemText="Open patient" onClick={() => open(alertHref(a), a.id)} />
                <OverflowMenuItem itemText="Mark as read" onClick={() => markRead([a.id])} />
              </OverflowMenu>
            </div>
            <p className="at-body">{a.detail}</p>
            <p className="at-helper">
              <Link href={alertHref(a)} size="sm" onClick={(e) => { e.preventDefault(); open(alertHref(a), a.id); }}>
                {a.p.name}
              </Link>{" "}
              · ID {a.p.id}
            </p>
            <div className="at-row">
              <StatusLabel text={a.severity} />
              <span className="at-helper">{timeAgo(a.at)}</span>
            </div>
          </li>
        ))}
      </ul>

      <Link href="/v2/alerts" renderIcon={ArrowRight} onClick={(e) => { e.preventDefault(); open("/v2/alerts"); }}>
        See all alerts by priority
      </Link>
    </div>
  );
}
