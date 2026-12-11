"use client";

// Top bar on Carbon's UI shell: logo, main links, clinic switcher, account menu.
// Carbon only: Header, HeaderNavigation, HeaderMenuItem, HeaderGlobalBar, Dropdown, MenuButton.

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Dropdown,
  Header,
  HeaderGlobalBar,
  HeaderMenuItem,
  HeaderNavigation,
  MenuButton,
  MenuItem,
  MenuItemDivider,
} from "@carbon/react";
import { signOut } from "@/lib/session";

const LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/patients", label: "Patients" },
];

export default function TopNav({ session }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, clinic, clinics, switchClinic } = session;

  return (
    <Header aria-label="Atenvia">
      <NextLink href="/dashboard" className="at-topbar-logo" aria-label="Atenvia, go to dashboard">
        <img src="/atenvia-logo.svg" alt="" width={103} height={24} />
      </NextLink>

      <HeaderNavigation aria-label="Main">
        {LINKS.map((l) => (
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
        <MenuButton label={user.name} kind="ghost" size="lg" menuAlignment="bottom-end">
          <MenuItem label={`${user.role} · ${user.email}`} disabled />
          <MenuItemDivider />
          <MenuItem label="Settings" onClick={() => {}} />
          <MenuItem label="Log out" onClick={() => { signOut(); router.push("/"); }} />
        </MenuButton>
      </HeaderGlobalBar>
    </Header>
  );
}
