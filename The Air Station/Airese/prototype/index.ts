// App entry.
// Normal runs (iOS, Android, web) use expo-router.
// `npm run preview` sets EXPO_PUBLIC_PREVIEW=1 to build the browser preview
// that is shown inside an iPhone frame (see /preview and /scripts).
// EXPO_PUBLIC_PREVIEW=storybook builds the live components for the design system page.
if (process.env.EXPO_PUBLIC_PREVIEW === '1') {
  require('./preview');
} else if (process.env.EXPO_PUBLIC_PREVIEW === 'storybook') {
  require('./preview/storybook');
} else {
  require('expo-router/entry');
}
