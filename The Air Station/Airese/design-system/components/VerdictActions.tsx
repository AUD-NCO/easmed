import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space, type ColorName } from '../theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export type Mood = 'calm' | 'watch' | 'urgent';

/**
 * The night's next step, by mood: its colour wherever it shows (the verdict, and the page's sticky footer
 * once that has scrolled away), so the two always match. Midnight label on each.
 */
const VERDICT_ACTION = {
  calm: 'accent', // Breath
  watch: 'lamp', // Lamp: the one warm light, for the action (Midnight on Lamp, 10:1)
  urgent: 'urgentAction', // coral: the one care action on a repeated pattern (BRAND §4); Midnight on it, 7.8:1
} as const satisfies Record<Mood, ColorName>;

export type VerdictAction = { label: string; icon?: IconName; onPress: () => void };

/**
 * The verdict's buttons, in the card and in the page's sticky footer (so the two always match): the
 * one next step as a pill in the mood's colour, and optionally a second, smaller choice beside it as a
 * round outlined icon button (e.g. the remedies). With a second button the pill drops its icon and
 * tightens its padding so its label stays on one line.
 */
export function VerdictActions({ mood, action, secondary, style }: { mood: Mood; action: VerdictAction; secondary?: VerdictAction & { icon: IconName }; style?: object }) {
  if (!secondary) return <Button label={action.label} icon={action.icon} color={VERDICT_ACTION[mood]} onPress={action.onPress} style={style} />;
  return (
    <View style={[styles.actions, style]}>
      <Button label={action.label} color={VERDICT_ACTION[mood]} onPress={action.onPress} style={styles.paired} />
      <Pressable
        onPress={secondary.onPress}
        accessibilityRole="button"
        accessibilityLabel={secondary.label}
        style={({ pressed }) => [styles.round, { borderColor: colors[VERDICT_ACTION[mood]] }, pressed && { opacity: 0.7 }]}
      >
        <Icon name={secondary.icon} size={24} color={VERDICT_ACTION[mood]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  paired: { flex: 1, paddingHorizontal: space.lg },
  round: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
