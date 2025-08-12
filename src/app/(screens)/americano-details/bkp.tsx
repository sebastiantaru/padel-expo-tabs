import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Themed';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { AmericanoEvent } from '@/types/americano';

export default function AmericanoDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState<AmericanoEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvent = async () => {
      if (typeof id !== 'string') return;

      try {
        const docRef = doc(db, 'americanoEvents', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setEvent({ id: docSnap.id, ...docSnap.data() } as AmericanoEvent);
        } else {
          setError('Americano event not found.');
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load event.');
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id]);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (error) return <Text style={{ color: 'red', marginTop: 40 }}>{error}</Text>;
  if (!event) return null;

  return (
    <Screen noScroll>
      <Pressable onPress={() => router.back()} style={{ marginBottom: 12 }}>
        <Text style={{ fontSize: 16 }}>← Back</Text>
      </Pressable>
      <Text style={styles.title}>{event.name ?? 'Americano Event'}</Text>
      <Text style={styles.label}>📍 {event.club} – {event.location}</Text>
      <Text style={styles.label}>🗓️ {event.date}</Text>
      <Text style={styles.label}>🕒 {event.startTime}</Text>
      <Text style={styles.label}>👥 Players: {event.players.length} / {event.maxPlayers}</Text>
      <Text style={styles.label}>🎾 Courts: {event.courts.length}</Text>
      <Text style={styles.label}>🚦 Phase: {event.phase} ({event.phaseStatus})</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
  },
});
