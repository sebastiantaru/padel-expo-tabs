// src/app/(app)/admin/fix-games.tsx
import React, { useState } from 'react';
import { Text, View, ScrollView } from '@/components/Themed';
import { Pressable, Alert } from 'react-native';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';

export default function FixGamesScreen() {
  const [status, setStatus] = useState<string>('');
  const [patchedCount, setPatchedCount] = useState<number | null>(null);

  const patchMissingMaxPlayers = async () => {
    setStatus('Processing...');
    try {
      const snapshot = await getDocs(collection(db, 'games'));
      const updates: Promise<void>[] = [];
      let count = 0;

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        if (data.maxPlayers === undefined) {
          updates.push(updateDoc(doc(db, 'games', docSnap.id), { maxPlayers: 4 }));
          count++;
        }
      }

      await Promise.all(updates);
      setPatchedCount(count);
      setStatus(`✅ Patched ${count} games.`);
    } catch (err) {
      console.error('Failed to patch games:', err);
      Alert.alert('Error', 'Failed to patch games.');
      setStatus('❌ Failed to patch games.');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[GlobalStyles.title, { fontSize: 24, textAlign: 'center', marginBottom: 16 }]}>Fix Games</Text>

        <Text style={{ marginBottom: 16 }}>
          This tool will scan all games and ensure they have the <Text style={{ fontWeight: 'bold' }}>maxPlayers</Text> field set to 4 if missing.
        </Text>

        <Pressable onPress={patchMissingMaxPlayers} style={{ marginVertical: 12 }}>
          <Text style={{ fontSize: 16, color: '#2e78b7', fontWeight: 'bold' }}>Run Fix</Text>
        </Pressable>

        {status && <Text style={{ marginTop: 12 }}>{status}</Text>}
        {patchedCount !== null && (
          <Text style={{ marginTop: 6 }}>
            {patchedCount === 0 ? 'No missing fields found.' : `✅ Updated ${patchedCount} games.`}
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}