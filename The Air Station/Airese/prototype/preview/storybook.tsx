/**
 * The design system page's live components (not part of the shipped app).
 * Mounts one story into every element with a data-story attribute: the app's own components,
 * so what people try on the page is what ships. Built by scripts/build-storybook.mjs; the page
 * itself is written by design-system/scripts/build-design-system.mjs.
 * To add a story: one entry in STORIES here, and a slot with its name on the page.
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  AppText,
  Avatar,
  BigNumber,
  Button,
  CARE_CTA,
  CheckInBanner,
  Checkbox,
  ClipPlayer,
  DataCard,
  FormDivider,
  FormGroup,
  FormInput,
  HOME_TABS,
  HourlyBars,
  IconButton,
  IconChoiceGrid,
  InfoButton,
  ListenButton,
  ListeningRing,
  MonthCalendar,
  PrivacyFooter,
  RecordDial,
  RulerPicker,
  SegmentedControl,
  SettingRow,
  SettingSwitch,
  SnoringChart,
  TabBar,
  WheelPicker,
  type Mood,
} from '../src/components';
import { HighlightTile, MellowSnoreTile, MellowVerdict } from '../src/components/ReportTrio';
import { benchmarks, classify, zoneOf } from '../src/lib/benchmarks';
import { useClipPlayer } from '../src/lib/clipPlayer';
import { CLIP_LABEL, clockAt, nightDetails, shortDuration, summary, type NightState } from '../src/lib/nightDetails';
import { BEFORE_SLEEP, optionsOf } from '../src/lib/nightNotes';
import { sampleNights } from '../src/lib/recordings';
import { calendarNights } from '../src/lib/reports';
import { RECORD_NOTE } from '../src/screens/NightScreen';
import { space } from '@ds/theme';

// Web only, so no react-dom types in the app (as in the design system's sheets).
const { createRoot } = require('react-dom/client') as { createRoot: (el: Element) => { render: (node: React.ReactNode) => void } };

const noop = () => {};
const toSound = () => document.querySelector('[data-story="night-in-sound"]')?.scrollIntoView({ block: 'center' }); // Listen goes to the recording, as in the app
const nights = sampleNights();

/** One night, three ways: the scores and the verdict change together, as on the report. */
function ThreeNights() {
  const [state, setState] = useState('ordinary');
  const d = nightDetails(nights[0], state as NightState);
  const tier = classify(d);
  const words = summary(d, tier);
  const marks = benchmarks(d);
  const snore = marks.find((m) => m.key === 'sound')!;
  const pauses = marks.find((m) => m.key === 'breathing')!;
  const mood: Mood = tier === 'severe' ? 'urgent' : tier === 'moderate' ? 'watch' : 'calm';
  return (
    <View style={{ gap: space.lg }}>
      <SegmentedControl
        label="Kind of night"
        segments={[
          { key: 'ordinary', label: 'Ordinary' },
          { key: 'moderate', label: 'Moderate' },
          { key: 'severe', label: 'Severe' },
        ]}
        selected={state}
        onSelect={setState}
      />
      <View key={state} style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <MellowSnoreTile
            fraction={Math.min(0.92, snore.value / snore.max)}
            value={String(snore.value)}
            name="Snore Score"
            level={zoneOf(snore).word}
            accessibilityLabel={`Snore Score: ${snore.value} out of 100, ${zoneOf(snore).word}`}
            action={<ListenButton accessibilityLabel="Listen to your snoring" onPress={toSound} />}
          />
          <HighlightTile
            fraction={Math.min(0.92, pauses.value / pauses.max)}
            name="Breathing pauses"
            level={zoneOf(pauses).word}
            accessibilityLabel={`Breathing pauses: ${zoneOf(pauses).word}`}
            action={<ListenButton attention={mood === 'urgent'} accessibilityLabel="Listen to a breathing pause" onPress={toSound} />}
            infoLabel="What’s a breathing pause?"
            onInfo={noop}
          />
        </View>
        <MellowVerdict
          mood={mood}
          title={words.headline}
          body={words.body}
          action={tier === 'ordinary' ? { label: 'Record tonight', onPress: noop } : { label: CARE_CTA.label, icon: CARE_CTA.icon, onPress: noop }}
          secondary={tier === 'moderate' ? { label: 'Use a remedy', icon: 'healing', onPress: noop } : undefined}
          note={tier === 'ordinary' ? RECORD_NOTE : undefined}
        />
      </View>
    </View>
  );
}

/** The chart picks the moment; the player plays it. */
function NightInSound() {
  const d = nightDetails(nights[0], 'moderate');
  const player = useClipPlayer();
  const [id, setId] = useState((d.featured.find((c) => c.type === 'Interrupted breathing') ?? d.featured[0]).id);
  const clip = d.featured.find((c) => c.id === id) ?? d.featured[0];
  return (
    <View style={{ gap: space.md }}>
      <DataCard title="Your night in sound">
        <SnoringChart d={d} moments={d.featured} selected={clip.id} onSelect={(c) => setId(c.id)} />
      </DataCard>
      <DataCard>
        <ClipPlayer clip={clip} time={clockAt(d, clip.at)} player={player} detail={`${CLIP_LABEL[clip.type]} · ${clip.seconds} sec`} />
      </DataCard>
    </View>
  );
}

function Calendar() {
  const [picked, setPicked] = useState(nights[0].id);
  return <MonthCalendar nights={calendarNights(nights)} selected={picked} first={nights[nights.length - 1].date} onPick={(n) => setPicked(n.night.id)} />;
}

function Snoring() {
  const d = nightDetails(nights[0], 'moderate');
  return (
    <DataCard shape="square" icon="graphic_eq" tone="snoring" label="Snoring">
      <BigNumber value={shortDuration(d.snoringMinutes)} />
      <View style={{ marginTop: space.lg }}>
        <HourlyBars hours={d.hourly} />
      </View>
    </DataCard>
  );
}

function CheckIn() {
  const [picked, setPicked] = useState<string[]>(['caffeine', 'ate-late']);
  const chosen = optionsOf(picked);
  return (
    <View style={{ gap: space.xl }}>
      <CheckInBanner text={chosen.length ? 'Bedtime check-in' : 'Add your Bedtime check-in'} icons={chosen.map((o) => o.icon)} onPress={noop} />
      <IconChoiceGrid options={BEFORE_SLEEP} selected={picked} onToggle={(id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])} />
    </View>
  );
}

function Tabs() {
  const [tab, setTab] = useState('home');
  return (
    <View style={{ height: 104 }}>
      <TabBar items={HOME_TABS} selected={tab} onSelect={setTab} />
    </View>
  );
}

function Switches() {
  const [on, setOn] = useState(true);
  return (
    <FormGroup title="Settings">
      <SettingSwitch icon="notifications" title="Bedtime reminder" detail="Every night at 10 pm" value={on} onChange={setOn} />
      <FormDivider />
      <SettingRow icon="location_on" title="Our centres" detail="Find The Air Station near you" chevron onPress={noop} />
    </FormGroup>
  );
}

function Form() {
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  return (
    <View style={{ gap: space.lg }}>
      <FormGroup title="Your name">
        <FormInput placeholder="First name" accessibilityLabel="First name" value={name} onChangeText={setName} />
      </FormGroup>
      <Checkbox checked={agreed} onToggle={() => setAgreed(!agreed)} label="I agree to the Terms">
        <AppText>I agree to the Terms</AppText>
      </Checkbox>
    </View>
  );
}

function Height() {
  const [cm, setCm] = useState(172);
  return <RulerPicker min={120} max={220} value={cm} onChange={setCm} label="Height" unit="cm" />;
}

function Year() {
  const [year, setYear] = useState(1984);
  return <WheelPicker min={1930} max={2013} value={year} onChange={setYear} label="Year of birth" />;
}

const STORIES: Record<string, () => React.ReactElement> = {
  'record-dial': () => (
    <View style={{ alignItems: 'center' }}>
      <RecordDial size={210} note="Private. Recordings stay on this phone." />
    </View>
  ),
  'listening-ring': () => (
    <View style={{ alignItems: 'center' }}>
      <ListeningRing size={250} onStop={noop} />
    </View>
  ),
  'three-nights': ThreeNights,
  'night-in-sound': NightInSound,
  calendar: Calendar,
  snoring: Snoring,
  'check-in': CheckIn,
  buttons: () => (
    <View style={{ gap: space.md }}>
      <Button label="Record tonight" onPress={noop} />
      <Button label="Talk to our sleep care team" color="lamp" onPress={noop} />
      <Button label="Talk to our sleep care team" color="urgentAction" icon={CARE_CTA.icon} onPress={noop} />
      <Button label="Not now" variant="quiet" onPress={noop} />
    </View>
  ),
  'small-buttons': () => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
      <IconButton icon="arrow_forward" label="Next" onPress={noop} />
      <Avatar initials="AT" onPress={noop} />
      <InfoButton onPress={noop} />
    </View>
  ),
  tabs: Tabs,
  switches: Switches,
  form: Form,
  ruler: Height,
  wheel: Year,
  privacy: () => <PrivacyFooter />,
};

const metrics = { frame: { x: 0, y: 0, width: 402, height: 874 }, insets: { top: 0, bottom: 0, left: 0, right: 0 } };

// Each story mounts when it's about to come into view, so arrival animations are seen and the page stays light.
const mount = (el: HTMLElement) => {
  const Story = STORIES[el.dataset.story!];
  if (!Story) return console.error(`No story called ${el.dataset.story}`);
  createRoot(el).render(
    <SafeAreaProvider initialMetrics={metrics} style={{ flex: undefined }}>
      <Story />
    </SafeAreaProvider>,
  );
  el.dataset.ready = '1';
};
const seen = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      mount(e.target as HTMLElement);
    }),
  { rootMargin: '200px' },
);
document.querySelectorAll<HTMLElement>('[data-story]').forEach((el) => seen.observe(el));
