import React, { useEffect, useState } from 'react';
import { StyleSheet, View, type Animated } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { colors } from '@ds/theme';

// The light: see-through strokes stacked from one head, each longer and fainter than the last, so they add
// up to a bright white point fading smoothly into a long Breath tail, with no steps or seams along the way.
const LAYERS = 24;
const WIDTH = 2.7;
const TRAIL = Array.from({ length: LAYERS }, (_, i) => {
  const t = (LAYERS - i) / LAYERS; // longest first, so the white head sits on top
  return { length: 0.02 + 0.4 * t * t, color: t > 0.5 ? colors.accent : colors.text, opacity: 0.12 + 0.4 * (1 - t) ** 2 };
});

/**
 * Two lights on opposite sides, running once around a border as `t` goes 0 → 1, fading in and out at the
 * very ends. `corner`: the border's radius.
 * Progress drives plain SVG props (animated SVG elements leak native-only props on web; see ScoreRing).
 */
export function BorderShine({ t, corner }: { t: Animated.Value; corner: number }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [p, setP] = useState(0);
  useEffect(() => {
    const id = t.addListener(({ value }) => setP(value));
    return () => t.removeListener(id);
  }, [t]);
  const width = box.width - WIDTH;
  const height = box.height - WIDTH;
  const r = corner - WIDTH / 2;
  const around = 2 * (width + height - 4 * r) + 2 * Math.PI * r;
  const fade = Math.sin((Math.min(1, p / 0.1, (1 - p) / 0.1) * Math.PI) / 2);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {box.width > 0 && p > 0 && p < 1 && (
        <Svg width={box.width} height={box.height}>
          {[0, 0.5].flatMap((ahead) =>
            TRAIL.map(({ length, color, opacity }) => (
              <Rect
                key={`${ahead}-${length}`}
                x={WIDTH / 2}
                y={WIDTH / 2}
                width={width}
                height={height}
                rx={r}
                ry={r}
                fill="none"
                stroke={color}
                strokeWidth={WIDTH}
                strokeOpacity={opacity * fade}
                strokeDasharray={`${around * length} ${around * (1 - length)}`}
                strokeDashoffset={around * (length - p - ahead)}
              />
            )),
          )}
        </Svg>
      )}
    </View>
  );
}
