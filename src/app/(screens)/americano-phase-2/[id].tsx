// src/app/(screens)/americano-phase-2/[id].tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  StyleSheet,
  Alert,
  TextInput,
  View as RNView,
} from 'react-native';
import { Text, View, ScrollView as TScrollView, useThemeColor } from '@/components/Themed';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { AmericanoEvent } from '@/types/americano';
import { redistributeCourtsForNextPhase } from '@/utils/americano';
import { useTheme } from '@react-navigation/native';
import Button from '@/components/ui/Button';

type Court = AmericanoEvent['courts'][number];
type Match = Court['matches'][number];

export const screenOptions = {
  title: 'Americano • Phase 2',
  headerShown: true,
  headerTitleAlign: 'center',
};

export default function AmericanoPhase2Screen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const { colors } = useTheme();
  const bg = useThemeColor({}, 'background');
  const border = useThemeColor({}, 'border');
  const text = useThemeColor({}, 'text');

  const [event, setEvent] = useState<AmericanoEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [scores, setScores] = useState<Record<string, { s1: string; s2: string }>>({});

  useEffect(() => {
    const run = async () => {
      if (typeof id !== 'string') {
        setLoading(false); // prevent stuck spinner
        return;
      }
      try {
        const ref = doc(db, 'americanoEvents', id);
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('Event not found');
        const data = { id: snap.id, ...(snap.data() as Omit<AmericanoEvent, 'id'>) } as AmericanoEvent;
        setEvent(data);
      } catch (e) {
        console.error(e);
        Alert.alert('Error', 'Failed to load Phase 2.');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  const allScoresEntered = useMemo(() => {
    if (!event) return false;
    return (
      event.courts.length > 0 &&
      event.courts.every((c) => c.matches.every((m) => m.scoreTeam1 !== null && m.scoreTeam2 !== null))
    );
  }, [event]);

  const onChangeScore = (courtIdx: number, matchIdx: number, team: 1 | 2, val: string) => {
    const key = `${courtIdx}-${matchIdx}`;
    setScores((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || { s1: '', s2: '' }), [team === 1 ? 's1' : 's2']: val },
    }));
  };

  const submitScore = async (courtIdx: number, matchIdx: number) => {
    if (!event) return;
    const key = `${courtIdx}-${matchIdx}`;
    const entry = scores[key];
    if (!entry) return Alert.alert('Enter both scores first.');

    const s1 = Number(entry.s1);
    const s2 = Number(entry.s2);
    if (Number.isNaN(s1) || Number.isNaN(s2)) {
      return Alert.alert('Scores must be numbers.');
    }

    try {
      const updatedCourts = event.courts.map((court, ci) =>
        ci === courtIdx
          ? {
              ...court,
              matches: court.matches.map((m, mi) =>
                mi === matchIdx ? { ...m, scoreTeam1: s1, scoreTeam2: s2 } : m
              ),
            }
          : court
      );

      await updateDoc(doc(db, 'americanoEvents', event.id), {
        courts: updatedCourts,
        _phase2Courts: updatedCourts, // snapshot
      });

      setEvent({ ...event, courts: updatedCourts });
    } catch (e) {
      console.error('submitScore', e);
      Alert.alert('Error', 'Failed to submit score.');
    }
  };

  const proceedToPhase3 = async () => {
    if (!event) return;
    if (!allScoresEntered) return Alert.alert('Incomplete', 'Enter all Phase 2 scores first.');
    try {
      const newCourts = redistributeCourtsForNextPhase(event);
      const ref = doc(db, 'americanoEvents', event.id);
      await updateDoc(ref, {
        courts: newCourts,
        _phase3Courts: newCourts,
        phase: 3,
        phaseStatus: 'in_progress',
      });
      router.push({ pathname: '/(screens)/americano-phase-3/[id]', params: { id: event.id } });
    } catch (e) {
      console.error('proceedToPhase3', e);
      Alert.alert('Error', 'Failed to generate Phase 3.');
    }
  };

  if (loading)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  if (!event) return null;

  return (
    <Screen>
      <TScrollView contentContainerStyle={[styles.container, { paddingBottom: 160 }]}>
        <Button title="← Back" onPress={() => router.back()} variant="ghost" />

        <Text style={styles.title}>Phase 2 — {event.club}</Text>
        <Text style={styles.label}>Players: {event.players.length}</Text>

        {event.courts.map((court, cIdx) => (
          <View key={court.courtNumber} style={[styles.card, { borderColor: border }]}>
            <Text style={[styles.cardTitle, { color: colors.primary }]}>Court {court.courtNumber}</Text>

            {court.matches.map((m, mIdx) => {
              const key = `${cIdx}-${mIdx}`;
              const s = scores[key] || { s1: '', s2: '' };
              const submitted = m.scoreTeam1 !== null && m.scoreTeam2 !== null;

              return (
                <View key={mIdx} style={[styles.matchBlock, { borderColor: border }]}>
                  <Text style={[styles.matchTitle, { color: text }]}>Match {mIdx + 1}</Text>

                  <RNView style={styles.row}>
                    <RNView style={styles.teamCol}>
                      <Text style={[styles.player, { color: text }]}>{m.players[0]}</Text>
                      <Text style={[styles.player, { color: text }]}>{m.players[1]}</Text>
                      <TextInput
                        style={[styles.scoreInput, { borderColor: border, color: text }]}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={border as string}
                        editable={!submitted}
                        value={submitted ? String(m.scoreTeam1) : s.s1}
                        onChangeText={(v) => onChangeScore(cIdx, mIdx, 1, v)}
                      />
                    </RNView>

                    <View style={[styles.vertDivider, { backgroundColor: border }]} />

                    <RNView style={styles.teamCol}>
                      <Text style={[styles.player, { color: text }]}>{m.players[2]}</Text>
                      <Text style={[styles.player, { color: text }]}>{m.players[3]}</Text>
                      <TextInput
                        style={[styles.scoreInput, { borderColor: border, color: text }]}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={border as string}
                        editable={!submitted}
                        value={submitted ? String(m.scoreTeam2) : s.s2}
                        onChangeText={(v) => onChangeScore(cIdx, mIdx, 2, v)}
                      />
                    </RNView>
                  </RNView>

                  {!submitted ? (
                    <Button
                      title="Submit Score"
                      onPress={() => submitScore(cIdx, mIdx)}
                      style={{ alignSelf: 'center', marginTop: 10 }}
                    />
                  ) : (
                    <Text style={[styles.submitted, { color: colors.primary }]}>✔ Score submitted</Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}

        {allScoresEntered && (
          <Button
            title="Proceed to Phase 3"
            onPress={proceedToPhase3}
            style={{ marginTop: 16 }}
          />
        )}
      </TScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  label: { fontSize: 16, fontWeight: '500', marginBottom: 4 },

  card: { marginTop: 14, padding: 12, borderRadius: 10, borderWidth: 1 },
  cardTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },

  matchBlock: { marginTop: 10, paddingTop: 8, borderTopWidth: 1 },
  matchTitle: { fontSize: 16, fontWeight: '600', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  teamCol: { flex: 1, alignItems: 'center' },
  vertDivider: { width: 1, height: '100%', marginHorizontal: 8 },
  player: { fontSize: 14, marginVertical: 2 },
  scoreInput: {
    width: 48,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 6,
    textAlign: 'center',
    marginTop: 6,
  },
  submitted: { marginTop: 8, fontSize: 13, fontWeight: '600' },
});
