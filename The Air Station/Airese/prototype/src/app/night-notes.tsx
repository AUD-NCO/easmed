import { router } from 'expo-router';
import { NightNotesScreen } from '../screens/NightNotesScreen';

/** The Bedtime check-in, from Recording. */
export default function NightNotes() {
  return <NightNotesScreen onClose={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />;
}
