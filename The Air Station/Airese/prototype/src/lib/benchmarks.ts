import { breathingPerHour, type NightDetails } from './nightDetails';

/**
 * Where tonight sits on a simple scale: a value and its band's word.
 * Never compared with other people (design-system/docs/BRAND.md).
 *
 * PLACEHOLDER RANGES for the prototype: Clinical must confirm every range and word before release.
 * Words stay calm: no "bad", no alarm.
 */
type Zone = { upTo: number; word: string };
export type Benchmark = {
  key: 'sound' | 'breathing' | 'sleep';
  value: number;
  max: number;
  zones: Zone[]; // in order along the scale
};

export function zoneOf(b: Benchmark) {
  return b.zones.find((z) => b.value <= z.upTo) ?? b.zones[b.zones.length - 1];
}

type Tier = 'ordinary' | 'moderate' | 'severe';
const TIERS: Tier[] = ['ordinary', 'moderate', 'severe'];

/**
 * The night's tier: the higher of its Snore Score band and its breathing pauses band (low, moderate,
 * high → ordinary, moderate, severe). No adding up: two moderates are still moderate.
 * The bands are the zones below (Snore Score 0–35, 36–70, 71–100; pauses under 5, 5–14.9, 15+ an hour):
 * provisional, to be confirmed by Engineering and tuned with real data.
 */
export function classify(d: NightDetails): Tier {
  const marks = benchmarks(d);
  const band = (key: Benchmark['key']) => {
    const b = marks.find((m) => m.key === key)!;
    return b.zones.indexOf(zoneOf(b));
  };
  return TIERS[Math.max(band('sound'), band('breathing'))];
}

export function benchmarks(d: NightDetails): Benchmark[] {
  return [
    {
      key: 'sound',
      value: d.soundScore,
      max: 100,
      zones: [
        { upTo: 35, word: 'Low' },
        { upTo: 70, word: 'Moderate' },
        { upTo: 100, word: 'High' },
      ],
    },
    {
      key: 'breathing', // pauses per hour of sleep
      value: breathingPerHour(d),
      max: 30,
      zones: [
        { upTo: 4.9, word: 'Rarely' },
        { upTo: 14.9, word: 'Sometimes' },
        { upTo: 30, word: 'Often' },
      ],
    },
    {
      key: 'sleep', // hours
      value: Math.round((d.sleepMinutes / 60) * 10) / 10,
      max: 11,
      zones: [
        { upTo: 6.99, word: 'Short' },
        { upTo: 9, word: 'In range' },
        { upTo: 11, word: 'Long' },
      ],
    },
  ];
}
