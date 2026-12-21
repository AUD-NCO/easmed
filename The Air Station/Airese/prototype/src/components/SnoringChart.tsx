import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { INTENSITY_LABEL, clockAt, type Clip, type Intensity, type NightDetails } from '../lib/nightDetails';
import { alpha, colors, loudness, motion, radius, space, useReducedMotion } from '@ds/theme';
import { AppText } from '@ds/components/AppText';

const DB_MIN = 30;
const DB_MAX = 90;
const GRID = [40, 60, 80];
const H = 200; // the chart's height
const LANE = 18; // breathing pauses above the plot

// The fill: one spiky shape with a vertical gradient through the `loudness` ramp. Each colour is pinned
// to its level's typical decibels (as in nightDetails), so the quiet floor stays cyan and only very loud
// peaks reach red.
const LEVEL_DB: Record<Intensity, number> = { light: 47, moderate: 54, loud: 61, veryLoud: 68 };
const LEVELS = (['light', 'moderate', 'loud', 'veryLoud'] as const).map((k) => ({ key: k, label: INTENSITY_LABEL[k], color: loudness[k], db: LEVEL_DB[k] }));
const TOP_DB = LEVELS[LEVELS.length - 1].db;

/**
 * The whole night's snoring: the sound level, every 20 seconds, as one filled shape. Faint guide lines
 * at 40, 60 and 80 dB, unlabelled.
 *   fill      the `loudness` ramp, cyan → yellow → orange → red, pinned to decibels (see LEVELS)
 *   lane      breathing pauses above the plot, as Iris pills, so colour is never the only cue
 *   moments   the ones you can hear, as rings on the axis; the chosen one filled, with a line up from it
 * A tap anywhere picks the nearest moment (`onSelect`).
 * Grows in once on arrival (slow ease-out); Reduce Motion: drawn at once.
 */
export function SnoringChart({ d, moments, selected, onSelect }: { d: NightDetails; moments: Clip[]; selected?: string; onSelect: (clip: Clip) => void }) {
  const reduced = useReducedMotion();
  const total = d.night.minutes;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, ''); // gradient ids, one set per chart on the page
  const [width, setWidth] = useState(0);

  const grow = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced || width === 0) return grow.setValue(1);
    Animated.timing(grow, {
      toValue: 1,
      duration: motion.slow.duration,
      easing: motion.slow.easeOut,
      useNativeDriver: motion.useNativeDriver,
    }).start();
  }, [reduced, width, grow]);

  const pick = (e: GestureResponderEvent) => {
    if (!width || !moments.length) return;
    const at = (Math.max(0, Math.min(width, e.nativeEvent.locationX)) / width) * total;
    onSelect(moments.reduce((best, c) => (Math.abs(c.at - at) < Math.abs(best.at - at) ? c : best)));
  };

  const x = (minute: number) => (minute / total) * width;
  const area = useMemo(() => (width ? areaPath(d.envelope, width) : ''), [d, width]);
  const hours = useMemo(() => {
    const first = (60 - (d.night.startMinutes % 60)) % 60;
    const marks: number[] = [];
    for (let m = first; m < total; m += 60) marks.push(m);
    return marks;
  }, [d, total]);
  const pillW = Math.max(4, (0.5 / total) * width);
  const chosen = moments.find((c) => c.id === selected);

  return (
    <View>
      <View
        onStartShouldSetResponder={() => true}
        onResponderGrant={pick}
        style={[styles.plot, webTouch]}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityHint="Tap near a ring to hear that moment"
        accessibilityLabel={`Snoring through the night, ${clockAt(d, 0)} to ${clockAt(d, total)}. ${d.breathingEvents.length} breathing pauses.`}
      >
        {width > 0 && (
          <>
            {/* Hour stripes and decibel grid (static) */}
            <Svg width={width} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
              {hours.map((m, i) =>
                i % 2 === 0 ? <Rect key={m} x={x(m)} y={LANE} width={x(Math.min(total, m + 60)) - x(m)} height={H - LANE} fill={alpha(colors.mist, 0.05)} /> : null,
              )}
              {GRID.map((db) => (
                <Line key={db} x1={0} x2={width} y1={yOf(db)} y2={yOf(db)} stroke={alpha(colors.mist, 0.14)} strokeWidth={1} strokeDasharray="3 5" />
              ))}
            </Svg>

            {/* The sound level: grows up from the baseline on arrival */}
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [
                    {
                      translateY: grow.interpolate({
                        inputRange: [0, 1],
                        outputRange: [H / 2, 0],
                      }),
                    },
                    {
                      scaleY: grow.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.001, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Svg width={width} height={H}>
                <Defs>
                  {/* Red at TOP_DB and above, down through orange and yellow to cyan at the floor */}
                  <LinearGradient id={`level${uid}`} x1="0" y1={yOf(TOP_DB)} x2="0" y2={H} gradientUnits="userSpaceOnUse">
                    {[...LEVELS].reverse().map((l) => (
                      <Stop key={l.key} offset={(TOP_DB - l.db) / (TOP_DB - DB_MIN)} stopColor={l.color} />
                    ))}
                  </LinearGradient>
                </Defs>
                <Path d={area} fill={`url(#level${uid})`} />
              </Svg>
            </Animated.View>

            {/* Baseline, breathing pauses and moments (static) */}
            <Svg width={width} height={H + 8} style={styles.overlay} pointerEvents="none">
              <Line x1={0} x2={width} y1={H - 0.5} y2={H - 0.5} stroke={alpha(colors.mist, 0.35)} strokeWidth={1} />
              {d.breathingEvents.map((at, i) => (
                <Rect key={i} x={x(at) - pillW / 2} y={2} width={pillW} height={8} rx={4} fill={colors.dataBreathing} />
              ))}
              {chosen && <Line x1={x(chosen.at)} x2={x(chosen.at)} y1={LANE - 4} y2={H} stroke={colors.text} strokeWidth={1.5} />}
              {moments.map((c) => (
                <Circle key={c.id} cx={x(c.at)} cy={H} r={c.id === selected ? 7 : 6} stroke={colors.text} strokeWidth={2} fill={c.id === selected ? colors.text : colors.surface} />
              ))}
            </Svg>
          </>
        )}
      </View>

      <View style={styles.ends}>
        <AppText variant="small" color="textMuted">
          {clockAt(d, 0)}
        </AppText>
        <AppText variant="small" color="textMuted">
          {clockAt(d, total)}
        </AppText>
      </View>

      {/* Legend: shape and colour together */}
      <View style={styles.legend}>
        <Key swatch={<View style={styles.keyPill} />} label="Breathing pause" />
        <Key swatch={<View style={styles.keyMoment} />} label="Moment to hear" />
      </View>
      <View style={styles.legend}>
        {LEVELS.map((l) => (
          <Key key={l.key} swatch={<View style={[styles.levelKey, { backgroundColor: l.color }]} />} label={l.label} />
        ))}
      </View>
    </View>
  );
}

function Key({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <View style={styles.key}>
      {swatch}
      <AppText variant="small" color="textMuted">
        {label}
      </AppText>
    </View>
  );
}

/** A sound level's height on the chart. */
const yOf = (db: number) => H - ((Math.max(DB_MIN, Math.min(DB_MAX, db)) - DB_MIN) / (DB_MAX - DB_MIN)) * (H - LANE);

/** The filled shape. With many samples to a pixel, the loudest in each column, so short peaks survive. */
function areaPath(env: number[], width: number) {
  const last = env.length - 1;
  const cols = Math.min(width, last);
  const points = Array.from({ length: Math.floor(cols) + 1 }, (_, c) => {
    const a = Math.floor((last * c) / cols);
    const b = Math.max(a + 1, Math.floor((last * (c + 1)) / cols));
    return `L${((c / cols) * width).toFixed(1)},${yOf(Math.max(...env.slice(a, b))).toFixed(1)}`;
  });
  return `M0,${H} ${points.join(' ')} L${width},${H} Z`;
}

/** Web: keep vertical page scroll; no text selection on tap. */
const webTouch = Platform.OS === 'web' ? ({ touchAction: 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', cursor: 'pointer' } as object) : null;

const styles = StyleSheet.create({
  plot: { height: H },
  overlay: { position: 'absolute', left: 0, top: 0, overflow: 'visible' },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.lg, rowGap: space.sm, marginTop: space.lg },
  key: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  keyPill: { width: 14, height: 8, borderRadius: 4, backgroundColor: colors.dataBreathing },
  keyMoment: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colors.text },
  levelKey: { width: 6, height: 18, borderRadius: radius.pill },
});
