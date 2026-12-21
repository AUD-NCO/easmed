import React, { useEffect, useId, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, gradients, motion, useReducedMotion } from '../theme';

// Glow strengths are capped so Moon body text stays at 7:1 or more even at the glow's brightest point
// (checked Oct 2026; the earlier 0.22 / 0.2 / 0.4 dipped to 6.8 and 6.3 at the corner).
const MOOD = {
  calm: { stops: gradients.hero, glow: colors.accent, strength: 0.1 },
  watch: { stops: gradients.heroWatch, glow: colors.lamp, strength: 0.1 },
  urgent: { stops: gradients.heroUrgent, glow: colors.flare, strength: 0.16 },
} as const;

/**
 * The night's mood as a card background: `calm` (blue, Breath glow), `watch` (a subtle warm dusk, Lamp glow),
 * `urgent` (wine into plum, a Flare glow that slowly breathes with the attention preset; Reduce Motion: it holds still).
 */
export function HeroBackground({ mood }: { mood: keyof typeof MOOD }) {
  const m = MOOD[mood];
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduced = useReducedMotion();
  const breathe = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (mood !== 'urgent' || reduced) return breathe.setValue(1);
    // Urgent: the glow inside the card slowly brightens and settles, then rests.
    const { duration, rest, easing } = motion.attention;
    breathe.setValue(0.45);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: duration / 2, easing, useNativeDriver: motion.useNativeDriver }),
        Animated.timing(breathe, { toValue: 0.45, duration: duration / 2, easing, useNativeDriver: motion.useNativeDriver }),
        Animated.delay(rest),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, reduced, breathe]);
  return (
    <>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id={`card${id}`} x1="0" y1="0" x2="1" y2="1">
            {m.stops.map((s) => (
              <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#card${id})`} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: breathe }]} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={`glow${id}`} cx="90%" cy="0%" r="75%">
              <Stop offset="0" stopColor={m.glow} stopOpacity={m.strength} />
              <Stop offset="1" stopColor={m.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="90%" cy="0%" r="75%" fill={`url(#glow${id})`} />
        </Svg>
      </Animated.View>
    </>
  );
}
