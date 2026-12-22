import React, { useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AppText } from '@ds/components/AppText';
import { BottomSheet } from '@ds/components/BottomSheet';
import { Button } from '@ds/components/Button';
import { Icon } from '@ds/components/Icon';
import { SettingRow } from '@ds/components/SettingRows';
import { alpha, colors, radius, space } from '@ds/theme';
import type { NoteOption } from '../lib/nightNotes';

const DISC = 44;

/**
 * On a night's report: one row saying how much was logged in its Bedtime check-in. Tap for a sheet with
 * each as an icon and its name, so the report stays short however many there are.
 * With onEdit: the sheet has Edit (forgot something at bedtime? add it in the morning), and a night with
 * nothing logged shows the row as "Add", which goes straight to the check-in.
 */
export function CheckInCard({ logged, onEdit }: { logged: NoteOption[]; onEdit?: () => void }) {
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const empty = logged.length === 0;
  return (
    <>
      <View style={styles.card}>
        <SettingRow
          icon="bedtime"
          title="Bedtime check-in"
          detail={empty ? 'Add' : `${logged.length} logged`}
          chevron
          onPress={empty ? onEdit : () => setOpen(true)}
        />
      </View>
      <BottomSheet visible={open} onClose={close} dragFrom="top" fit>
        <AppText variant="heading" color="text" accessibilityRole="header">
          Bedtime check-in
        </AppText>
        <ScrollView style={{ maxHeight: height * 0.5, marginTop: space.lg }} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {logged.map((x) => (
            <View key={x.id} style={styles.item} accessible accessibilityLabel={x.label}>
              <View style={styles.disc}>
                <Icon name={x.icon} size={24} color="text" />
              </View>
              <AppText variant="small" color="textMuted" numberOfLines={2} style={styles.label}>
                {x.label}
              </AppText>
            </View>
          ))}
        </ScrollView>
        <Button label="Got it" onPress={close} style={{ marginTop: space.xl }} />
        {onEdit && (
          <Button
            label="Edit"
            variant="quiet"
            onPress={() => {
              close();
              onEdit();
            }}
            style={{ marginTop: space.sm }}
          />
        )}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.card },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.xs, rowGap: space.lg },
  item: { width: '25%', alignItems: 'center', paddingHorizontal: space.xs },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.moon, 0.08) },
  label: { marginTop: space.sm, textAlign: 'center' },
});
