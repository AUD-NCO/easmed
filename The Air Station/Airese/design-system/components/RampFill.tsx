import React, { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { loudnessRamp, rampStops } from '../theme';

/**
 * Fills its parent with the loudness ramp, from the start of the scale to the colour `to` reaches:
 * the same gradient as the score rings, for column bars, from the bottom. Size and corners come from the parent (give it `overflow: 'hidden'`).
 */
export function RampFill({ to }: { to: number }) {
  const id = `ramp${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          {rampStops(loudnessRamp, to).map((s) => (
            <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
