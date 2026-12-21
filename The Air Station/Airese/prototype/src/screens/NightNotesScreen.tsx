import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, DetailPage, FormTitle, Icon, IconChoiceGrid, PAGE_SIDE } from '../components';
import { BEFORE_SLEEP, REMEDY_GROUPS, previousNotes, saveTonight, useNightNotes } from '../lib/nightNotes';
import { useNights } from '../lib/recordings';
import { space } from '@ds/theme';

/**
 * Bedtime check-in (code: Night Notes), opened from Recording: what happened today that may affect
 * tonight, then any remedies for tonight, as icons to tap. It goes with the night when recording stops.
 * "Same as last night" fills in the previous night's choices in one tap (shown while there are any to add).
 * Done saves (and says how many are chosen); back leaves without saving.
 * Same template as a night's details (DetailPage): "‹ Back", large title, sticky header.
 */
export function NightNotesScreen({ onClose, slideIn = Platform.OS === 'web' }: { onClose: () => void; slideIn?: boolean }) {
  const notes = useNightNotes();
  const [draft, setDraft] = useState<string[]>(notes.tonight);
  const toggle = (id: string) => setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const toAdd = previousNotes(notes, useNights()).filter((id) => !draft.includes(id));

  return (
    <DetailPage
      backLabel="Recording"
      title="Bedtime check-in"
      subtitle="Anything that may affect tonight."
      onBack={onClose}
      slideIn={slideIn}
      footer={(leave) => (
        <Button
          label={draft.length ? `Done · ${draft.length} selected` : 'Done'}
          onPress={() => {
            saveTonight(draft);
            leave(onClose);
          }}
        />
      )}
    >
      <View style={styles.side}>
        {toAdd.length > 0 && (
          <Pressable onPress={() => setDraft((d) => [...d, ...toAdd])} accessibilityRole="button" hitSlop={4} style={({ pressed }) => [styles.same, pressed && { opacity: 0.7 }]}>
            <Icon name="history" size={20} color="accent" />
            <AppText color="accent">Same as last night</AppText>
          </Pressable>
        )}
        <View style={styles.group}>
          <IconChoiceGrid options={BEFORE_SLEEP} selected={draft} onToggle={toggle} />
        </View>
        <AppText variant="heading" color="text" accessibilityRole="header" style={styles.remedies}>
          Using a remedy tonight?
        </AppText>
        {REMEDY_GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <FormTitle title={group.title} />
            <IconChoiceGrid options={group.options} selected={draft} onToggle={toggle} />
          </View>
        ))}
      </View>
    </DetailPage>
  );
}

const styles = StyleSheet.create({
  side: { paddingHorizontal: PAGE_SIDE },
  group: { marginTop: space.lg },
  remedies: { marginTop: space.xxl },
  same: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.sm, minHeight: 44, marginTop: space.md },
});
