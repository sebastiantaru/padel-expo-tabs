// src\app\(app)\admin\patchPlayerStats.tsx
import React, { useState } from 'react';
import { Text, View, ScrollView } from '@/components/Themed';
import { Pressable, Alert } from 'react-native';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';

export default function FixPlayerStatsScreen() {
  const [status, setStatus] = useState<string>('');
  const [patchedCount, setPatchedCount] = useState<number | null>(null);

  const patchMissingPlayerStats = async () => {
    setStatus('Processing...');
    try {
      const snapshot = await getDocs(collection(db, 'players'));
      const updates: Promise<void>[] = [];
      let count = 0;

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        const updateData: any = {};

        if (data.gamesWon === undefined) updateData.gamesWon = 0;
        if (data.gamesLost === undefined) updateData.gamesLost = 0;

        if (Object.keys(updateData).length > 0) {
          updates.push(updateDoc(doc(db, 'players', docSnap.id), updateData));
          count++;
        }
      }

      await Promise.all(updates);
      setPatchedCount(count);
      setStatus(`✅ Patched ${count} players.`);
    } catch (err) {
      console.error('Failed to patch player stats:', err);
      Alert.alert('Error', 'Failed to patch player stats.');
      setStatus('❌ Failed to patch player stats.');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[GlobalStyles.title, { fontSize: 24, textAlign: 'center', marginBottom: 16 }]}>Fix Player Stats</Text>

        <Text style={{ marginBottom: 16 }}>
          This tool ensures all players have the <Text style={{ fontWeight: 'bold' }}>gamesWon</Text> and <Text style={{ fontWeight: 'bold' }}>gamesLost</Text> fields.
        </Text>

        <Pressable onPress={patchMissingPlayerStats} style={{ marginVertical: 12 }}>
          <Text style={{ fontSize: 16, color: '#2e78b7', fontWeight: 'bold' }}>Run Fix</Text>
        </Pressable>

        {status && <Text style={{ marginTop: 12 }}>{status}</Text>}
        {patchedCount !== null && (
          <Text style={{ marginTop: 6 }}>
            {patchedCount === 0 ? 'No missing stats found.' : `✅ Updated ${patchedCount} players.`}
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}
