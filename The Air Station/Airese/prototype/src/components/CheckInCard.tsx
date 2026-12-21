import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@ds/components/AppText';
import { DataCard } from '@ds/components/DataCard';
import { Icon } from '@ds/components/Icon';
import { alpha, colors, space } from '@ds/theme';
import type { NoteOption } from '../lib/nightNotes';

const DISC = 44;

/** On a night's report: what was logged in its Bedtime check-in, as icons with their names. To read, not to tap. */
export function CheckInCard({ logged }: { logged: NoteOption[] }) {
  return (
    <DataCard title="Bedtime check-in">
      <View style={styles.grid} accessible accessibilityLabel={logged.map((x) => x.label).join(', ')}>
        {logged.map((x) => (
          <View key={x.id} style={styles.item}>
            <View style={styles.disc}>
              <Icon name={x.icon} size={24} color="text" />
            </View>
            <AppText variant="small" color="textMuted" numberOfLines={2} style={styles.label}>
              {x.label}
            </AppText>
          </View>
        ))}
      </View>
    </DataCard>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs, rowGap: space.lg },
  item: { width: '25%', alignItems: 'center', paddingHorizontal: space.xs },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.moon, 0.08) },
  label: { marginTop: space.sm, textAlign: 'center' },
});
