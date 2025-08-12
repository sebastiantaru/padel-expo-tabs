// src/components/HomeEventList.tsx
import React, { useEffect, useState } from 'react';
import { SectionList, StyleSheet, Pressable } from 'react-native';
import { Text, View } from './Themed';
import { useThemeColor } from './Themed';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Game } from '@/types/game';
import { AmericanoEvent } from '@/types/americano';
import { generateGameName } from '@/utils/generateGameName';
import { parseISO, format, isBefore, startOfToday } from 'date-fns';
import { useRouter } from 'expo-router';

type GamePreview = {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  club: string;
  type: 'game' | 'americano';
  playerCount?: number;
  maxPlayers?: number;
};

type Section = {
  title: string;
  data: GamePreview[];
};

export type HomeEventListProps = {
  refreshing: boolean;
  onRefreshed: () => void;
  ListHeaderComponent?: React.ReactElement | (() => React.ReactElement);
  ListFooterComponent?: React.ReactElement | (() => React.ReactElement);
};

export default function HomeEventList({
  refreshing,
  onRefreshed,
  ListHeaderComponent,
  ListFooterComponent,
}: HomeEventListProps) {
  const [sections, setSections] = useState<Section[]>([]);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const cardBackground = useThemeColor({}, 'surface');
  const shadowColor = useThemeColor({}, 'text');

  const fetchGames = async () => {
    try {
      const [gamesSnap, americanosSnap] = await Promise.all([
        getDocs(collection(db, 'games')),
        getDocs(collection(db, 'americanoEvents')),
      ]);

      const games: GamePreview[] = gamesSnap.docs.map((doc) => {
        const game = doc.data() as Game;
        return {
          id: doc.id,
          name: game.name ?? generateGameName(game.level),
          date: game.date,
          time: game.startTime?.slice(11, 16) ?? '--:--',
          location: game.location,
          club: game.club,
          type: 'game',
          playerCount: game.players?.length ?? 0,
          maxPlayers: game.maxPlayers ?? 4,
        };
      });

      const americanos: GamePreview[] = americanosSnap.docs.map((doc) => {
        const event = doc.data() as AmericanoEvent;
        return {
          id: doc.id,
          name: event.name ?? 'Americano Event',
          date: event.date,
          time: event.startTime?.slice(0, 5) ?? '--:--',
          location: event.location,
          club: event.club ?? 'Unknown Club',
          type: 'americano',
          playerCount: event.players?.length ?? 0,
          maxPlayers: event.maxPlayers ?? 16,
        };
      });

      const allGames = [...games, ...americanos].filter((game) => {
        return !isBefore(parseISO(game.date), startOfToday());
      });

      allGames.sort((a, b) => a.date.localeCompare(b.date));

      const grouped: Record<string, GamePreview[]> = {};
      allGames.forEach((game) => {
        const label = format(parseISO(game.date), 'EEEE, MMMM d');
        if (!grouped[label]) grouped[label] = [];
        grouped[label].push(game);
      });

      const formattedSections: Section[] = Object.entries(grouped).map(([title, data]) => ({ title, data }));
      setSections(formattedSections);
    } catch (err) {
      console.error(err);
      setError('Failed to load events.');
    } finally {
      onRefreshed();
    }
  };

  useEffect(() => {
    if (!refreshing) fetchGames();
  }, []);

  useEffect(() => {
    if (refreshing) fetchGames();
  }, [refreshing]);

  if (error) {
    return <Text style={{ marginTop: 40, color: 'red' }}>{error}</Text>;
  }

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => `${item.type}-${item.id}`}
      onRefresh={() => {
        if (!refreshing) {
          onRefreshed();
          fetchGames();
        }
      }}
      refreshing={refreshing}
      ListHeaderComponent={ListHeaderComponent ? () => <>{ListHeaderComponent}</> : undefined}
      ListFooterComponent={ListFooterComponent ? () => <>{ListFooterComponent}</> : undefined}
      ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 40 }}>No upcoming events.</Text>}
      contentContainerStyle={styles.container}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push(`/(screens)/${item.type}-details/${item.id}`)}
          style={[
            styles.card,
            cardBackground ? { backgroundColor: cardBackground } : {},
            shadowColor ? { shadowColor: shadowColor } : {},
          ]}
        >
          <Text style={styles.title}>{item.type === 'game' ? '🎾' : '🏟️'} {item.name}</Text>
          <Text style={styles.detail}>📍 {item.club}</Text>
          <Text style={styles.detail}>🕒 {item.time}</Text>
          <Text style={styles.detail}>👥 {item.playerCount} / {item.maxPlayers} players</Text>
        </Pressable>
      )}
      renderSectionHeader={({ section: { title } }) => (
        <Text style={styles.sectionTitle}>{title}</Text>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 8,
  },
  card: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  detail: {
    fontSize: 14,
    opacity: 0.7,
  },
});
