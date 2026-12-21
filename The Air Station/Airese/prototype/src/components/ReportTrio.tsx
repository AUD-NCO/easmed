import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { AppText } from '@ds/components/AppText';
import { Icon, type IconName } from '@ds/components/Icon';
import { HeroBackground } from '@ds/components/HeroBackground';
import { InfoButton } from '@ds/components/InfoButton';
import { ScoreRing } from '@ds/components/ScoreRing';
import { VerdictActions, type Mood, type VerdictAction } from '@ds/components/VerdictActions';
import { alpha, colors, dataInk, loudnessRamp, motion, radius, space, type, useReducedMotion } from '@ds/theme';

/** The top of a report: Snore Score and Breathing pauses side by side, then the verdict. */
export function ReportTrio({ snore, pauses, verdict }: { snore: React.ReactNode; pauses: React.ReactNode; verdict: React.ReactNode }) {
  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        {snore}
        {pauses}
      </View>
      {verdict}
    </View>
  );
}

/**
 * The report's Breathing pauses tile, on the blue card colours, the same at every level: the highlight
 * says "look here", not how bad it is (a severe night may be down to snoring alone).
 * Arrives with a flip. The ring breathes throughout (ambient). Reduce Motion: it fades in and all of it holds still.
 */
export function HighlightTile({ fraction, name, level, accessibilityLabel, action, infoLabel, onInfo }: { fraction: number; name: string; level: string; accessibilityLabel: string; action?: React.ReactNode; infoLabel: string; onInfo: () => void }) {
  const reduced = useReducedMotion();
  const [arrive] = useState(() => new Animated.Value(0)); // 0 turned away, 1 facing
  const [breath] = useState(() => new Animated.Value(0)); // 0 out, 1 in
  useEffect(() => {
    Animated.timing(arrive, { toValue: 1, duration: motion.slow.duration, easing: motion.slow.easeOut, useNativeDriver: motion.useNativeDriver }).start();
    const { duration, easing } = motion.ambient;
    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: duration / 2, easing, useNativeDriver: motion.useNativeDriver }),
        Animated.timing(breath, { toValue: 0, duration: duration / 2, easing, useNativeDriver: motion.useNativeDriver }),
      ]),
    );
    if (!reduced) breathing.start();
    return () => breathing.stop();
  }, [arrive, breath, reduced]);
  const turn = reduced ? [] : [{ perspective: 800 }, { rotateY: arrive.interpolate({ inputRange: [0, 1], outputRange: ['90deg', '0deg'] }) }];
  return (
    <Animated.View style={[styles.lit, { opacity: arrive, transform: turn }]}>
      <View style={styles.litFill} pointerEvents="none">
        <HeroBackground mood="calm" />
      </View>
      <View accessible accessibilityLabel={accessibilityLabel} style={{ alignItems: 'center' }}>
        <View>
          <Animated.View
            pointerEvents="none"
            style={[styles.halo, { opacity: breath, transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }]}
          />
          <Animated.View style={{ transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>
            <ScoreRing fraction={fraction} ramp={loudnessRamp} size={96} stroke={10}>
              <Icon name="airwave" size={40} color="text" />
            </ScoreRing>
          </Animated.View>
        </View>
        <AppText color="text" style={styles.name} numberOfLines={1}>
          {name}
        </AppText>
        <LevelChip level={level} ink={dataInk('breathing', fraction)} />
      </View>
      {action ? <View style={styles.litAction}>{action}</View> : null}
      <View style={styles.litInfo}>
        <InfoButton size={20} label={infoLabel} onPress={onInfo} />
      </View>
    </Animated.View>
  );
}

/** The report's Snore Score tile, with the same stronger level chip as the tile beside it. */
export function MellowSnoreTile({ fraction, value, name, level, accessibilityLabel, action }: { fraction: number; value: string; name: string; level: string; accessibilityLabel: string; action?: React.ReactNode }) {
  return (
    <View style={styles.mellowSnore}>
      <View accessible accessibilityLabel={accessibilityLabel} style={{ alignItems: 'center' }}>
        <ScoreRing fraction={fraction} ramp={loudnessRamp} size={96} stroke={10}>
          <AppText variant="title" color="text" numberOfLines={1}>
            {value}
          </AppText>
        </ScoreRing>
        <AppText color="text" style={styles.name} numberOfLines={1}>
          {name}
        </AppText>
        <LevelChip level={level} ink={dataInk('snoring', fraction)} />
      </View>
      {action ? <View style={styles.litAction}>{action}</View> : null}
    </View>
  );
}

/** A level on a Moon wash with a fine edge: no new colour, only the dot the ring already ends in. Moon text 7:1+ on either card. */
function LevelChip({ level, ink }: { level: string; ink: string }) {
  return (
    <View style={styles.level}>
      <View style={[styles.dot, { backgroundColor: ink }]} />
      <AppText variant="small" color="text">
        {level}
      </AppText>
    </View>
  );
}

/** The report's verdict, over the night’s mood colours, softened. The next step stays in the mood's colour, as on the report. `note`: one small line under the button, the reason to tap it. */
export function MellowVerdict({ mood, title, body, action, secondary, note }: { mood: Mood; title: string; body: string; action: VerdictAction; secondary?: VerdictAction & { icon: IconName }; note?: string }) {
  return (
    <View style={styles.mellow}>
      <View style={styles.mellowMood} pointerEvents="none">
        <HeroBackground mood={mood} />
      </View>
      <AppText variant="heading" color="text" accessibilityRole="header">
        {title}
      </AppText>
      <AppText color="text" style={{ marginTop: space.sm }}>
        {body}
      </AppText>
      <VerdictActions mood={mood} action={action} secondary={secondary} style={{ marginTop: space.xl }} />
      {note ? (
        <AppText variant="small" color="text" style={{ marginTop: space.md, textAlign: 'center' }}>
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.md },
  lit: { flex: 1, alignItems: 'center', borderRadius: radius.card, paddingHorizontal: space.md, paddingTop: space.xl, paddingBottom: space.lg },
  litFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', borderRadius: radius.card, borderWidth: 1, borderColor: alpha(colors.accent, 0.24) },
  halo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 48, backgroundColor: alpha(colors.accent, 0.1) },
  mellowSnore: { flex: 1, alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.card, paddingHorizontal: space.md, paddingTop: space.xl, paddingBottom: space.lg },
  litInfo: { position: 'absolute', top: space.md, right: space.md },
  litAction: { alignSelf: 'stretch', marginTop: 'auto', paddingTop: space.lg },
  mellow: { overflow: 'hidden', backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.xl },
  mellowMood: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.55 },
  row: { flexDirection: 'row', gap: space.md },
  name: { marginTop: space.lg, fontFamily: type.heading.fontFamily, fontWeight: type.heading.fontWeight },
  level: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 28, paddingHorizontal: space.md, borderRadius: radius.pill, marginTop: space.sm, backgroundColor: alpha(colors.moon, 0.14), borderWidth: 1, borderColor: alpha(colors.moon, 0.2) },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
