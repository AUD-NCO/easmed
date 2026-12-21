import React, { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppText } from '@ds/components/AppText';
import { BottomSheet } from '@ds/components/BottomSheet';
import { Button } from '@ds/components/Button';
import { Checkbox } from '@ds/components/Checkbox';
import { Icon, type IconName } from '@ds/components/Icon';
import { colors, radius, space } from '@ds/theme';
import { hideSetupGuide } from '../lib/setupGuide';

const TIPS: { icon: IconName; text: string }[] = [
  { icon: 'hotel', text: 'Put your phone by your bed' },
  { icon: 'battery_charging_full', text: 'Plug it in' },
  { icon: 'volume_off', text: 'Keep the room quiet' },
];

/**
 * How to set up for the night: a photo (to come), three tips and Start recording. Opens from the record
 * button on Home, before recording starts. Tapping outside closes it without recording.
 */
export function SetupGuideSheet({ visible, onStart, onClose }: { visible: boolean; onStart: () => void; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const [hide, setHide] = useState(false);
  const leave = (then: () => void) => {
    hideSetupGuide(hide);
    then();
  };
  return (
    <BottomSheet visible={visible} onClose={() => leave(onClose)} fit>
      {/* Empty for now. Marketing and Engineering to supply a photo of where the phone hears best (about 1280 × 900). */}
      <View style={[styles.photo, { height: Math.min(230, height * 0.28) }]} />
      <AppText variant="heading" color="text" accessibilityRole="header" style={{ marginTop: space.xl }}>
        Before you sleep
      </AppText>
      <View style={styles.tips}>
        {TIPS.map((t) => (
          <View key={t.text} style={styles.tip}>
            <Icon name={t.icon} size={24} color="accent" />
            <AppText color="text" style={{ flex: 1 }}>
              {t.text}
            </AppText>
          </View>
        ))}
      </View>
      <Button label="Start recording" onPress={() => leave(onStart)} style={{ marginTop: space.xl }} />
      <View style={{ marginTop: space.sm }}>
        <Checkbox checked={hide} onToggle={() => setHide(!hide)} label="Don’t show again">
          Don’t show again
        </Checkbox>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', borderRadius: radius.lg, backgroundColor: colors.background },
  tips: { gap: space.md, marginTop: space.lg },
  tip: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
