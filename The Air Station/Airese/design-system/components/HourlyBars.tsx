import React, { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { alpha, colors } from '../theme';
import { RampFill } from './RampFill';

const HEIGHT = 44;
const GAP = 3;
const FULL = 60; // minutes that reach the top of the ramp: a whole hour of snoring

/**
 * Snoring minutes in each hour of the night, as a small sparkline for a square card. Each bar runs through
 * the loudness ramp up to the colour its value reaches, like the score rings; hours with none show a faint
 * neutral stub. Heights are relative to the night's busiest hour, colours to a whole hour, so a quiet night stays cyan.
 */
export function HourlyBars({ hours }: { hours: { label: string; minutes: number }[] }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...hours.map((h) => h.minutes));
  const barW = width > 0 ? (width - GAP * (hours.length - 1)) / hours.length : 0;
  return (
    <View style={{ height: HEIGHT }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 &&
        hours.map((h, i) => (
          <View
            key={h.label}
            style={{
              position: 'absolute',
              left: i * (barW + GAP),
              bottom: 0,
              width: barW,
              height: Math.max(3, (h.minutes / max) * HEIGHT),
              borderRadius: 2,
              overflow: 'hidden',
              backgroundColor: h.minutes ? undefined : alpha(colors.moon, 0.14),
            }}
          >
            {h.minutes > 0 && <RampFill to={h.minutes / FULL} />}
          </View>
        ))}
    </View>
  );
}
