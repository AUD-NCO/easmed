"use client";

// Settings, kept plain (Dec 2026 call): your name, email and mobile, and your password.
// Registering doctors and their access lives in Doctors, not here.
// Carbon only: Grid/Column, Tile with Layer (so fields are grey on the white card, as on the login),
// TextInput, PasswordInput, Button, InlineNotification, Stack.

import { useState } from "react";
import { Button, Column, Grid, InlineNotification, Layer, PasswordInput, Stack, TextInput, Tile } from "@carbon/react";
import { useAppSession } from "@/components/AppShell";

export default function SettingsPage() {
  const { user } = useAppSession();
  const [saved, setSaved] = useState(null);
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [pwError, setPwError] = useState("");

  function changePassword(e) {
    e.preventDefault();
    if (!pw.current) return setPwError("Enter your current password.");
    if (pw.next.length < 8) return setPwError("Use at least 8 characters.");
    if (pw.next !== pw.again) return setPwError("The two new passwords don't match.");
    setPwError("");
    setPw({ current: "", next: "", again: "" });
    setSaved("password");
  }

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <div className="at-page-head">
          <div className="at-stack-02">
            <h1 className="at-page-title">Settings</h1>
            <p className="at-body">{user.role}</p>
          </div>
        </div>
      </Column>

      <Column sm={4} md={8} lg={8}>
        <Tile>
          <Layer className="at-card-inset">
          <form onSubmit={(e) => { e.preventDefault(); setSaved("profile"); }}>
            <Stack gap={6}>
              <h2 className="at-section-title">Your details</h2>
              <TextInput id="s-name" size="lg" labelText="Full name" defaultValue={user.name} />
              <TextInput id="s-email" size="lg" type="email" labelText="Work email" helperText="You log in with this" defaultValue={user.email} />
              <TextInput id="s-phone" size="lg" type="tel" labelText="Mobile number" helperText="Log-in codes are sent here" defaultValue={user.phone} />
              {saved === "profile" && <InlineNotification kind="success" lowContrast hideCloseButton title="Details saved." />}
              <div><Button type="submit">Save details</Button></div>
            </Stack>
          </form>
          </Layer>
        </Tile>
      </Column>

      <Column sm={4} md={8} lg={8}>
        <Tile>
          <Layer className="at-card-inset">
          <form onSubmit={changePassword} noValidate>
            <Stack gap={6}>
              <h2 className="at-section-title">Password</h2>
              <PasswordInput id="s-current" size="lg" labelText="Current password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
              <PasswordInput id="s-next" size="lg" labelText="New password" helperText="At least 8 characters" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
              <PasswordInput id="s-again" size="lg" labelText="Type it again" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
              {pwError && <InlineNotification kind="error" lowContrast hideCloseButton title={pwError} />}
              {saved === "password" && !pwError && <InlineNotification kind="success" lowContrast hideCloseButton title="Password changed." />}
              <div><Button type="submit">Change password</Button></div>
            </Stack>
          </form>
          </Layer>
        </Tile>
      </Column>
    </Grid>
  );
}
