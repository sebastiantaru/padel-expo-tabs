import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text, useThemeColor } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { useSession } from '@/ctx';
import { fetchUserGameHistory } from '@/utils/fetchUserGameHistory';
import { Game } from '@/types/game';

export default function GameHistoryScreen() {
  const { playerProfile } = useSession();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  const cardBackground = useThemeColor({}, 'surface');
  const textColor = useThemeColor({}, 'text');

  useEffect(() => {
    if (playerProfile?.uid) {
      fetchUserGameHistory(playerProfile.uid).then(setGames).finally(() => setLoading(false));
    }
  }, [playerProfile]);

  const renderItem = ({ item }: { item: Game }) => (
    <View style={[styles.card, { backgroundColor: cardBackground }]}>
      <Text style={[styles.title, { color: textColor }]}>{item.name || 'Padel Match'}</Text>
      <Text style={{ color: textColor }}>{item.date} at {item.club}</Text>
      <Text style={{ color: textColor }}>
        Score: {item.score?.team1.join('-')} vs {item.score?.team2.join('-')}
      </Text>
    </View>
  );

  return (
    <Screen noScroll>
      <View style={{ flex: 1, padding: 16 }}>
        <Text style={[styles.header, { color: textColor }]}>Game History</Text>
        {loading ? (
          <Text style={{ color: textColor }}>Loading...</Text>
        ) : (
          <FlatList
            data={games}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 40 }}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  card: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
});
