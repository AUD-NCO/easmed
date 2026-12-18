"use client";

// Account settings in a modal: profile, password, notifications.
// Carbon only: Modal, Tabs, Select, TextInput, PasswordInput, Checkbox, Stack.

import { useState } from "react";
import {
  Modal,
  PasswordInput,
  Select,
  SelectItem,
  Stack,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  TextInput,
  Checkbox,
} from "@carbon/react";

export default function SettingsModal({ open, user, onClose }) {
  const [tab, setTab] = useState(0);
  const isDoctor = user.name.startsWith("Dr.");
  const [first, ...rest] = user.name.replace(/^(Dr\.|Nurse)\s+/, "").split(" ");

  return (
    <Modal
      open={open}
      size="md"
      modalHeading="Account settings"
      primaryButtonText="Save changes"
      secondaryButtonText="Cancel"
      onRequestClose={onClose}
      onRequestSubmit={onClose}
    >
      <Tabs selectedIndex={tab} onChange={({ selectedIndex }) => setTab(selectedIndex)}>
        <TabList aria-label="Account settings">
          <Tab>Profile</Tab>
          <Tab>Password</Tab>
          <Tab>Notifications</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            <Stack gap={6}>
              <Select id="salutation" labelText="Salutation" defaultValue={isDoctor ? "Dr." : "Ms."}>
                {["Dr.", "Prof.", "Mr.", "Ms.", "Mdm."].map((s) => <SelectItem key={s} value={s} text={s} />)}
              </Select>
              <div className="at-v1-two">
                <TextInput id="first-name" labelText="First name" defaultValue={first} />
                <TextInput id="last-name" labelText="Last name" defaultValue={rest.join(" ")} />
              </div>
              <TextInput id="settings-email" type="email" labelText="Email" defaultValue={user.email} />
              <TextInput id="settings-phone" type="tel" labelText="Mobile number" helperText="Used for log-in codes" defaultValue={user.phone} />
            </Stack>
          </TabPanel>
          <TabPanel>
            <Stack gap={6}>
              <PasswordInput id="current-password" labelText="Current password" autoComplete="current-password" />
              <PasswordInput id="new-password" labelText="New password" helperText="At least 8 characters" autoComplete="new-password" />
              <PasswordInput id="confirm-password" labelText="Type it again" autoComplete="new-password" />
            </Stack>
          </TabPanel>
          <TabPanel>
            <Stack gap={6}>
              <Checkbox id="n-critical" labelText="Email me about critical alerts" defaultChecked />
              <Checkbox id="n-weekly" labelText="Weekly summary of my patients" defaultChecked />
              <Checkbox id="n-notes" labelText="Email me when someone replies to my note" />
            </Stack>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </Modal>
  );
}
