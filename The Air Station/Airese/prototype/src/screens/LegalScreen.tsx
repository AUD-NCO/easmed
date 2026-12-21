import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { AppText, DetailPage, InlineLink, PAGE_SIDE } from '../components';
import { CONTACT_URL, PRIVACY_POLICY } from '../lib/privacyPolicy';
import { space } from '@ds/theme';

export type LegalDoc = 'terms' | 'privacy';

const TITLES: Record<LegalDoc, string> = { terms: 'Terms and Conditions', privacy: 'Privacy Policy' };

/**
 * Privacy Policy (the approved text, lib/privacyPolicy) and Terms and Conditions (placeholder until
 * Legal supplies them). Opened from Create account and from Profile.
 */
export function LegalScreen({ doc, onBack, backLabel = 'Back' }: { doc: LegalDoc; onBack: () => void; backLabel?: string }) {
  return (
    <DetailPage backLabel={backLabel} title={TITLES[doc]} subtitle={doc === 'privacy' ? PRIVACY_POLICY.updated : undefined} onBack={onBack}>
      <View style={styles.body}>
        {doc === 'privacy' ? <PrivacyPolicy /> : <AppText color="textMuted">The full text will appear here.</AppText>}
      </View>
    </DetailPage>
  );
}

function PrivacyPolicy() {
  return (
    <>
      <View style={styles.section}>
        {PRIVACY_POLICY.intro.map((p) => (
          <AppText key={p} color="text">
            {p}
          </AppText>
        ))}
      </View>
      {PRIVACY_POLICY.sections.map((s) => (
        <View key={s.title} style={styles.section}>
          <AppText variant="heading" color="text" accessibilityRole="header">
            {s.title}
          </AppText>
          {s.body.map((p) =>
            typeof p === 'string' ? (
              <AppText key={p} color="textMuted">
                {p}
              </AppText>
            ) : (
              <View key={p.contact} style={styles.contact}>
                <AppText color="textMuted">{p.contact}</AppText>
                <InlineLink onPress={() => Linking.openURL(CONTACT_URL).catch(() => {})}>Contact Us</InlineLink>
              </View>
            ),
          )}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: PAGE_SIDE, marginTop: space.xl, paddingBottom: space.xxl, gap: space.xxl },
  section: { gap: space.md },
  contact: { gap: space.sm, alignItems: 'flex-start' },
});
