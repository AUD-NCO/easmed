"use client";

// V1 app frame, after the earlier screen direction: a fixed left navigation (Dashboard, Patients),
// and a top bar with patient search, notifications and the account menu.
// Carbon only: UI shell (Header, HeaderGlobalBar, HeaderGlobalAction, SideNav), Search, Popover, MenuButton.

import { createContext, useContext, useState } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  MenuButton,
  MenuItem,
  MenuItemDivider,
  Popover,
  PopoverContent,
  Search,
  SideNav,
  SideNavItems,
  SideNavLink,
} from "@carbon/react";
import { Dashboard, Notification, NotificationNew, UserMultiple } from "@carbon/icons-react";
import patientsData from "@/data/patients.json";
import { signOut, useSession } from "@/lib/session";
import V1Palette from "@/components/v1/Palette";
import { alertsOf } from "@/lib/v1";
import Notifications from "@/components/v1/Notifications";
import SettingsModal from "@/components/v1/SettingsModal";

const V1Context = createContext(null);
export const useV1 = () => useContext(V1Context);

const LINKS = [
  { href: "/v1/dashboard", label: "Dashboard", icon: Dashboard },
  { href: "/v1/patients", label: "Patients", icon: UserMultiple },
];

export default function Shell({ children }) {
  const session = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [read, setRead] = useState([]);
  const [query, setQuery] = useState("");

  if (!session.ready) return null;
  const { user } = session;
  const patients = patientsData.filter((p) => user.clinicIds.includes(p.clinicId));
  const alerts = alertsOf(patients).map((a, i) => ({ ...a, unread: i < 5 && !read.includes(a.id) }));
  const unread = alerts.filter((a) => a.unread).length;

  const ctx = {
    user,
    patients,
    alerts,
    unread,
    markRead: (ids) => setRead((r) => [...new Set([...r, ...ids])]),
    openNotifications: () => setNotifOpen(true),
  };

  return (
    <V1Context.Provider value={ctx}>
      <V1Palette>
      <Header aria-label="Atenvia" className="at-shell">
        <NextLink href="/v1/dashboard" className="at-topbar-logo" aria-label="Atenvia, go to dashboard">
          <img src="/atenvia-logo-white.svg" alt="" width={103} height={24} />
        </NextLink>

        <HeaderGlobalBar>
          <form
            className="at-v1-search"
            role="search"
            onSubmit={(e) => { e.preventDefault(); router.push(`/v1/patients?q=${encodeURIComponent(query.trim())}`); }}
          >
            <Search
              id="global-search"
              size="lg"
              labelText="Search patients"
              placeholder="Search patients by name or ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && query.trim()) { e.preventDefault(); router.push(`/v1/patients?q=${encodeURIComponent(query.trim())}`); } }}
            />
          </form>
          <Popover open={notifOpen} align="bottom-end" onRequestClose={() => setNotifOpen(false)} dropShadow>
            <HeaderGlobalAction
              aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
              isActive={notifOpen}
              onClick={() => setNotifOpen((o) => !o)}
              tooltipAlignment="end"
            >
              {unread ? <NotificationNew size={20} /> : <Notification size={20} />}
            </HeaderGlobalAction>
            <PopoverContent className="at-light">
              <Notifications onClose={() => setNotifOpen(false)} />
            </PopoverContent>
          </Popover>
          <MenuButton label={user.name} kind="ghost" size="lg" menuAlignment="bottom-end">
            <MenuItem label={`${user.role} · ${user.email}`} disabled />
            <MenuItemDivider />
            <MenuItem label="Account settings" onClick={() => setSettingsOpen(true)} />
            <MenuItem label="Log out" onClick={() => { signOut(); router.push("/v1"); }} />
          </MenuButton>
        </HeaderGlobalBar>
      </Header>

      <SideNav aria-label="Main" isFixedNav expanded isChildOfHeader={false} className="at-shell">
        <SideNavItems>
          {LINKS.map((l) => (
            <SideNavLink key={l.href} as={NextLink} href={l.href} renderIcon={l.icon} isActive={pathname.startsWith(l.href)} large>
              {l.label}
            </SideNavLink>
          ))}
        </SideNavItems>
      </SideNav>

      <main className="at-v1-content">{children}</main>

      <SettingsModal open={settingsOpen} user={user} onClose={() => setSettingsOpen(false)} />
      </V1Palette>
    </V1Context.Provider>
  );
}
