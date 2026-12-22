import { router, useLocalSearchParams } from 'expo-router';
import { NightNotesScreen } from '../screens/NightNotesScreen';

/** The Bedtime check-in: from Home (tonight, before recording), or from a night's report (?night=<id>, to edit that night's). */
export default function NightNotes() {
  const { night } = useLocalSearchParams<{ night?: string }>();
  return <NightNotesScreen nightId={night || undefined} onClose={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />;
}
