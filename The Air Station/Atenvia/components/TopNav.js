"use client";

// Top bar on Carbon's UI shell: logo, main links (Doctors and Machines for The Air Station team only),
// clinic switcher, alerts (bell), account menu.
// Carbon only: Header, HeaderNavigation, HeaderMenuItem, HeaderGlobalBar, Dropdown, MenuButton.

import { useState } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Dropdown,
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuItem,
  HeaderNavigation,
  MenuButton,
  MenuItem,
  MenuItemDivider,
  Popover,
  PopoverContent,
} from "@carbon/react";
import { Notification, NotificationNew } from "@carbon/icons-react";
import AlertsPanel from "@/components/AlertsPanel";
import { clearAlertsRead } from "@/components/AppShell";
import { signOut } from "@/lib/session";

// Doctors and Machines are for The Air Station team only: the doctors on the panel and what
// each can see, and the CPAP fleet.
const LINKS = [
  { href: "/v2/dashboard", label: "Dashboard" },
  { href: "/v2/patients", label: "Patients" },
  { href: "/v2/doctors", label: "Doctors", internalOnly: true },
  { href: "/v2/machines", label: "Machines", internalOnly: true },
];

export default function TopNav({ session }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clinic, clinics, switchClinic, isInternal, unread } = session;
  const [alertsOpen, setAlertsOpen] = useState(false);

  return (
    <Header aria-label="Atenvia" className="at-shell">
      <NextLink href="/v2/dashboard" className="at-topbar-logo" aria-label="Atenvia, go to dashboard">
        <img src="/atenvia-logo-white.svg" alt="" width={103} height={24} />
      </NextLink>

      <HeaderNavigation aria-label="Main">
        {LINKS.filter((l) => !l.internalOnly || isInternal).map((l) => (
          <HeaderMenuItem key={l.href} as={NextLink} href={l.href} isActive={pathname.startsWith(l.href)}>
            {l.label}
          </HeaderMenuItem>
        ))}
      </HeaderNavigation>

      <HeaderGlobalBar>
        {clinics.length > 1 && (
          <Dropdown
            id="clinic-switch"
            type="inline"
            autoAlign
            size="lg"
            titleText="Clinic"
            hideLabel
            label="Clinic"
            items={clinics}
            itemToString={(c) => (c ? c.name : "")}
            selectedItem={clinic}
            onChange={({ selectedItem }) => selectedItem && switchClinic(selectedItem.id)}
          />
        )}
        {/* Alerts: The Air Station team only (no notifications for doctors in version 1, 22 Dec review) */}
        {isInternal && <Popover open={alertsOpen} align="bottom-end" onRequestClose={() => setAlertsOpen(false)} dropShadow>
          <HeaderGlobalAction
            aria-label={unread ? `Alerts, ${unread} new` : "Alerts"}
            isActive={alertsOpen}
            onClick={() => setAlertsOpen((o) => !o)}
            tooltipAlignment="end"
          >
            {unread ? <NotificationNew size={20} /> : <Notification size={20} />}
          </HeaderGlobalAction>
          <PopoverContent className="at-light">
            <AlertsPanel onClose={() => setAlertsOpen(false)} />
          </PopoverContent>
        </Popover>}
        <MenuButton label={user.name} kind="ghost" size="lg" menuAlignment="bottom-end">
          <MenuItem label={`${user.role} · ${user.email}`} disabled />
          <MenuItemDivider />
          <MenuItem label="Settings" onClick={() => router.push("/v2/settings")} />
          <MenuItem label="Log out" onClick={() => { signOut(); clearAlertsRead(); router.push("/v2"); }} />
        </MenuButton>
      </HeaderGlobalBar>
    </Header>
  );
}
