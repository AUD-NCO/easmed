import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { AppText, BottomSheet, Button, CARE_CTA, CareRequestSheet, CautionSheet, DetailPage, ExplainSheet, FormDivider, FormGroup, Icon, Logo, PAGE_SIDE, PermissionSheet, SettingRow, SettingSwitch, Toast, type Caution } from '../components';
import { deleteAccount, logOut, useAccount } from '../lib/account';
import { EXPLAIN } from '../lib/nightDetails';
import { usePermissionStatus } from '../lib/permissionStatus';
import { ensureSampleProfile, initials, phoneDisplay, setNotificationPref, useNotificationPrefs, useProfile } from '../lib/profile';
import { deleteAllRecordings, useAudioDeleted, useNights } from '../lib/recordings';
import { alpha, colors, space } from '@ds/theme';

export type ProfileSheet = 'delete-recordings' | 'delete-account' | 'log-out';
type Confirm = Exclude<ProfileSheet, 'log-out'>;
type About = 'how' | 'privacy' | 'terms';

// Before deleting: what goes and what stays (CautionSheet)
const CAUTION: Record<Confirm, Caution> = {
  'delete-recordings': {
    title: 'Delete all recordings',
    heading: 'Are you sure you wish to delete? This can’t be undone.',
    lead: 'We’ll delete all audio recordings. Your Morning and Bedtime check-ins, reports and insights for each night stay as they are.',
    keep: 'Keep my recordings',
    confirm: 'Delete all recordings',
  },
  'delete-account': {
    title: 'Delete account',
    lead: 'Your account, details, recordings, reports and notes will be deleted for good.',
    points: [
      { icon: 'group', title: 'A doctor can use your reports', body: 'Weeks of nights tell a sleep expert more than one.' },
      { icon: 'logout', title: 'Taking a break?', body: 'Log out instead. Everything’s here when you’re back.' },
      { icon: 'lock', title: 'Nothing is kept', body: 'Every copy is deleted, on your phone and ours.' },
    ],
    keep: 'Keep my account',
    confirm: 'Delete account',
  },
};

// PLACEHOLDERS: Legal and Product to supply the privacy policy and terms (link out once published).
const ABOUT: Record<About, { title: string; body: string }> = {
  how: {
    title: 'How Snoraire works',
    body: 'Snoraire listens through your phone’s microphone while you sleep. It picks out snoring, pauses in breathing, coughs and movement, keeps short clips you can play back, and shows how each night compares with your usual. It all happens on your phone.',
  },
  privacy: { title: 'Privacy policy', body: `${EXPLAIN.privacy.body} The full privacy policy will be linked here.` },
  terms: { title: 'Terms of use', body: 'The terms of use will be linked here.' },
};

/**
 * Profile (account settings), opened from the avatar on Home. One short page of
 * rows; anything with a form or switches opens one level down. Order follows what people come for:
 *
 *   you          initials (no photo), name, email · Edit details ›
 *   sleep care   Talk to our sleep care team (asks for a call back) · Our centres ›   (same words and icon everywhere: CARE_CTA)
 *   settings     Bedtime reminder (a switch; "Turn on" while notifications are off) · Microphone ("Turn on" while it's off)
 *   about        How Snoraire works · Privacy policy · Terms of use
 *   account      Change password › · Log out (your email under it; asks first)
 *   your data    Delete all recordings (a full sheet first: what goes, why keep it). No Delete account in V1.
 *   brand        the Snoraire logo, "Powered by The Air Station", where your data lives, the version: quiet, at the end
 *
 */
const MIC_OFF = {
  title: 'Turn off the microphone',
  body: 'This is done in your phone’s Settings, under Snoraire → Microphone. Snoraire can’t record your night without it.',
};

export function ProfileScreen({
  backLabel = 'Home',
  onBack,
  onOpenDetails,
  onOpenCentres,
  onOpenChangePassword,
  onLoggedOut,
  onAccountDeleted,
  demoSheet,
}: {
  backLabel?: string;
  onBack: () => void;
  onOpenDetails: () => void;
  onOpenCentres: () => void;
  onOpenChangePassword: () => void;
  onLoggedOut: () => void;
  /** After Delete account: the account and everything on the phone are gone; start again. */
  onAccountDeleted: () => void;
  /** Demo nav: open on one of the sheets. */
  demoSheet?: ProfileSheet;
}) {
  useEffect(ensureSampleProfile, []); // prototype: the demo nav can open Profile before onboarding
  const profile = useProfile();
  const nights = useNights();
  const audioDeleted = useAudioDeleted();
  const prefs = useNotificationPrefs();
  const notificationsOn = usePermissionStatus('notifications') === 'granted';
  const micOn = usePermissionStatus('microphone') === 'granted';
  const [micSheet, setMicSheet] = useState(false);
  const [micOffSheet, setMicOffSheet] = useState(false); // switching the microphone off: it's done in Settings
  const [notificationsSheet, setNotificationsSheet] = useState(false);
  const account = useAccount();
  const [confirm, setConfirm] = useState<Confirm | null>(demoSheet && demoSheet !== 'log-out' ? demoSheet : null);
  const [lastConfirm, setLastConfirm] = useState<Confirm>(demoSheet === 'delete-account' ? 'delete-account' : 'delete-recordings'); // keeps the copy while the sheet closes
  const [logOutSheet, setLogOutSheet] = useState(demoSheet === 'log-out');
  const [about, setAbout] = useState<About | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // Back from Change password: say it worked (only for a change made while Profile is open)
  const changedAt = account.passwordChangedAt;
  const [seenChange, setSeenChange] = useState(changedAt);
  if (changedAt !== seenChange) {
    setSeenChange(changedAt);
    if (changedAt) setToast('Password changed');
  }
  const [careSheet, setCareSheet] = useState(false);
  const name = `${profile.firstName} ${profile.lastName}`.trim();
  const contact = profile.phone ? phoneDisplay(profile) : profile.email;
  const version = Constants.expoConfig?.version ?? '';

  const ask = (c: Confirm) => {
    setLastConfirm(c);
    setConfirm(c);
  };
  const confirmed = () => {
    setConfirm(null);
    if (lastConfirm === 'delete-recordings') {
      deleteAllRecordings();
      setToast('All recordings deleted');
    } else {
      deleteAccount();
      onAccountDeleted();
    }
  };

  return (
    <>
      <DetailPage backLabel={backLabel} title="Profile" onBack={onBack}>
        <View style={styles.body}>
          {/* You */}
          <Pressable onPress={onOpenDetails} accessibilityRole="button" accessibilityLabel={`${name || 'Add your details'}${contact ? `, ${contact}` : ''}. Edit details`} style={({ pressed }) => [styles.you, pressed && { opacity: 0.8 }]}>
            <View style={styles.avatar}>
              {initials(profile) ? (
                <AppText variant="heading" color="text">
                  {initials(profile)}
                </AppText>
              ) : (
                <Icon name="person" size={28} color="text" />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="heading" color="text" numberOfLines={1}>
                {name || 'Add your details'}
              </AppText>
              <AppText variant="small" color={name ? 'textMuted' : 'accent'} numberOfLines={1}>
                {name ? contact || 'Edit details' : 'Name, phone and a little about you'}
              </AppText>
            </View>
            <Icon name="chevron_right" size={22} color="textMuted" />
          </Pressable>

          {/* Sleep care: the way to a person, high up */}
          <FormGroup title="Sleep care">
            <SettingRow icon={CARE_CTA.icon} title={CARE_CTA.label} chevron onPress={() => setCareSheet(true)} />
            <FormDivider />
            <SettingRow icon="location_on" title="Our centres" detail="Find The Air Station near you" chevron onPress={onOpenCentres} />
          </FormGroup>

          {/* Settings */}
          <FormGroup title="Settings">
            {notificationsOn ? (
              <SettingSwitch icon="notifications" title="Bedtime reminder" detail="Every night at 10 pm" value={prefs.bedtime} onChange={(on) => setNotificationPref('bedtime', on)} />
            ) : (
              <SettingRow icon="notifications" title="Bedtime reminder" detail="Notifications are off" action={{ label: 'Turn on', onPress: () => setNotificationsSheet(true) }} />
            )}
            <FormDivider />
            {/* Microphone: the switch shows the permission. On asks for it; off says it's done in the phone's
                Settings (an app can't take back its own permission), with a way there on a phone. */}
            <SettingSwitch icon="mic" title="Microphone" value={micOn} onChange={(on) => (on ? setMicSheet(true) : setMicOffSheet(true))} />
          </FormGroup>

          {/* About */}
          <FormGroup title="About">
            <SettingRow icon="info" title="How Snoraire works" chevron onPress={() => setAbout('how')} />
            <FormDivider />
            <SettingRow icon="lock" title="Privacy policy" chevron onPress={() => setAbout('privacy')} />
            <FormDivider />
            <SettingRow icon="description" title="Terms of use" chevron onPress={() => setAbout('terms')} />
          </FormGroup>

          {/* Account */}
          <FormGroup title="Account">
            <SettingRow icon="key" title="Change password" chevron onPress={onOpenChangePassword} />
            <FormDivider />
            <SettingRow icon="logout" title="Log out" detail={account.account?.email || profile.email || undefined} onPress={() => setLogOutSheet(true)} />
          </FormGroup>

          {/* Your data: last, on its own */}
          <FormGroup title="Your data">
            <SettingRow
              icon="delete"
              title="Delete all recordings"
              detail={audioDeleted ? 'Audio deleted. Reports stay.' : nights.length ? `${nights.length} nights on this phone` : 'No recordings on this phone'}
              disabled={audioDeleted || !nights.length}
              onPress={() => ask('delete-recordings')}
            />
            {/* Delete account: not in V1 (the sheet and deleteAccount() stay for later) */}
          </FormGroup>

          {/* Brand: quiet, at the end */}
          <View style={styles.brand} accessible accessibilityLabel={`Snoraire, powered by The Air Station. Version ${version}`}>
            <Logo width={70} color="mist" />
            <AppText variant="small" color="textMuted" style={{ marginTop: space.lg }}>
              Powered by The Air Station
            </AppText>
            {version ? (
              <AppText variant="caption" color="textMuted" style={{ marginTop: space.xs }}>
                {`Version ${version}`}
              </AppText>
            ) : null}
          </View>
        </View>
      </DetailPage>

      <PermissionSheet kind="microphone" visible={micSheet} onAllowed={() => setMicSheet(false)} onNotNow={() => setMicSheet(false)} />
      {/* Bedtime reminder while notifications are off: allow them, and the reminder is on */}
      <PermissionSheet
        kind="notifications"
        visible={notificationsSheet}
        onAllowed={() => {
          setNotificationsSheet(false);
          setNotificationPref('bedtime', true);
        }}
        onNotNow={() => setNotificationsSheet(false)}
      />
      <ExplainSheet content={about ? ABOUT[about] : null} onClose={() => setAbout(null)} />
      <CareRequestSheet visible={careSheet} onClose={() => setCareSheet(false)} />
      <ExplainSheet
        content={micOffSheet ? MIC_OFF : null}
        onClose={() => setMicOffSheet(false)}
        action={Platform.OS === 'web' ? undefined : { label: 'Open Settings', onPress: () => (setMicOffSheet(false), Linking.openSettings().catch(() => {})) }}
        dismissLabel={Platform.OS === 'web' ? undefined : 'Not now'}
      />

      <CautionSheet content={CAUTION[lastConfirm]} visible={confirm !== null} onKeep={() => setConfirm(null)} onConfirm={confirmed} />

      {/* Log out: a quick check, nothing is lost */}
      <BottomSheet visible={logOutSheet} onClose={() => setLogOutSheet(false)} fit>
        <AppText variant="heading" color="text" accessibilityRole="header" style={styles.center}>
          Log out?
        </AppText>
        <AppText color="textMuted" style={[styles.center, { marginTop: space.sm }]}>
          Your recordings stay safe. Log in with your email and password to carry on.
        </AppText>
        <Button
          label="Log out"
          onPress={() => {
            setLogOutSheet(false);
            logOut();
            onLoggedOut();
          }}
          style={{ marginTop: space.xl }}
        />
        <Button label="Cancel" variant="quiet" onPress={() => setLogOutSheet(false)} style={{ marginTop: space.sm }} />
      </BottomSheet>

      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: PAGE_SIDE, marginTop: space.xl, gap: space.xl },
  you: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: 64 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: alpha(colors.moon, 0.24),
  },
  brand: { alignItems: 'center', paddingTop: space.xxl * 2, paddingBottom: space.xxl, marginTop: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  center: { textAlign: 'center' },
});
