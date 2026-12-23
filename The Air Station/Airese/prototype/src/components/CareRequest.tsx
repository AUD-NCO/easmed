import React, { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '@ds/components/AppText';
import { BottomSheet } from '@ds/components/BottomSheet';
import { Button } from '@ds/components/Button';
import { Icon } from '@ds/components/Icon';
import { Logo } from '@ds/components/Logo';
import { space } from '@ds/theme';
import { phoneDisplay, useProfile } from '../lib/profile';

/**
 * "Talk to our sleep care team": the same words and icon everywhere it appears (Profile, Our centres,
 * the night report), and the same sheet behind it.
 */
export const CARE_CTA = { label: 'Talk to our sleep care team', icon: 'record_voice_over' } as const;

/** What's shared, in one place, so every entry point says the same thing. */
export const CARE_SHARE = {
  night: 'When you ask for a call back, we share your name, phone number and this night’s report with our sleep care team.',
  recent: 'When you ask for a call back, we share your name, phone number and your recent nights with our sleep care team.',
};

/**
 * One sheet, two steps. First, with the Snoraire logo (who's asking), it says what will be shared and asks to
 * go ahead (Request a call back) or not (Not now). Request sends it, and the same sheet changes to the thanks.
 * From a night's report the night's report is shared; from Profile and Our centres, recent nights.
 * Engineering: on Request, send name, phone and the night (or recent nights summary) to The Air Station (the CRM payload).
 */
export function CareRequestSheet({ visible, onClose, night = false }: { visible: boolean; onClose: () => void; night?: boolean }) {
  const profile = useProfile();
  const phone = profile.phone ? ` on ${phoneDisplay(profile)}` : '';
  const [requested, setRequested] = useState(false);
  // Back to the first step on reopening, not on closing: the thanks stays while the sheet slides away
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setRequested(false);
  }
  return (
    <BottomSheet visible={visible} onClose={onClose} fit>
      {requested ? (
        <View accessibilityLiveRegion="polite">
          <Icon name="check_circle" size={56} color="accent" />
          <AppText variant="heading" color="text" accessibilityRole="header" style={{ marginTop: space.lg }}>
            Thanks, we’ll be in touch
          </AppText>
          <AppText color="textMuted" style={{ marginTop: space.sm }}>
            {`Our sleep care team will call you${phone} within 3 working days.`}
          </AppText>
          <Button label="Done" onPress={onClose} style={{ marginTop: space.xl }} />
        </View>
      ) : (
        <>
          <Logo width={65} />
          <AppText variant="heading" color="text" accessibilityRole="header" style={{ marginTop: space.lg }}>
            {CARE_CTA.label}
          </AppText>
          <AppText color="textMuted" style={{ marginTop: space.sm }}>
            {night ? CARE_SHARE.night : CARE_SHARE.recent}
          </AppText>
          <Button label="Request a call back" onPress={() => setRequested(true)} style={{ marginTop: space.xl }} />
          <Button label="Not now" variant="quiet" onPress={onClose} style={{ marginTop: space.sm }} />
        </>
      )}
    </BottomSheet>
  );
}
