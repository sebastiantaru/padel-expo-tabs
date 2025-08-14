// src/app/(screens)/game-details/[id].tsx
import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { Text, View as TView, ScrollView as TScrollView } from '@/components/Themed';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Game, PlayerInfo } from '@/types/game';
import { useSession } from '@/ctx';
import Screen from '@/components/layout/Screen';
import AssignTeamsModal from '@/components/modals/AssignTeamsModal';
import ScoreUpdateModal from '@/components/modals/ScoreUpdateModal';
import { applyEloUpdate } from '@/utils/applyEloUpdate';
import { useTheme } from '@react-navigation/native';
import Button from '@/components/ui/Button';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { session, playerProfile } = useSession();
  const { colors } = useTheme();

  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);

  // Safe checks (booleans)
  const isJoined = !!game?.players?.some((p) => p.uid === session);
  const isReserve = !!game?.reserves?.some((p) => p.uid === session);
  const isCreator = !!(session && game?.createdBy === session);

  useEffect(() => {
    const fetchGame = async () => {
      if (typeof id !== 'string') {
        setLoading(false); // prevent stuck loading
        return;
      }

      try {
        const docRef = doc(db, 'games', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const gameData = { id: docSnap.id, ...docSnap.data() } as Game;
          setGame(gameData);
        } else {
          setError('Game not found.');
        }
      } catch (err) {
        console.error(err);
        setError('Failed to load game.');
      } finally {
        setLoading(false);
      }
    };

    fetchGame();
  }, [id]);

  const handleJoinLeave = async () => {
    if (!game || !playerProfile || typeof id !== 'string') return;

    try {
      const docRef = doc(db, 'games', id);
      const isPlayer = game.players?.some((p) => p.uid === playerProfile.uid);
      const isResIn = game.reserves?.some((p) => p.uid === playerProfile.uid);

      let updatedPlayers = [...(game.players ?? [])];
      let updatedReserves = [...(game.reserves ?? [])];

      if (isPlayer || isResIn) {
        updatedPlayers = updatedPlayers.filter((p) => p.uid !== playerProfile.uid);
        updatedReserves = updatedReserves.filter((p) => p.uid !== playerProfile.uid);

        const max = game.maxPlayers ?? 4;
        if (updatedPlayers.length < max && updatedReserves.length > 0) {
          const promoted = updatedReserves.shift()!;
          updatedPlayers.push(promoted);
        }
      } else {
        const newEntry: PlayerInfo = {
          uid: playerProfile.uid,
          name: playerProfile.name,
          elo: playerProfile.elo,
        };
        const max = game.maxPlayers ?? 4;

        if (updatedPlayers.length < max) {
          updatedPlayers.push(newEntry);
        } else {
          updatedReserves.push(newEntry);
        }
      }

      await updateDoc(docRef, {
        players: updatedPlayers,
        reserves: updatedReserves,
      });

      setGame({ ...game, players: updatedPlayers, reserves: updatedReserves });
    } catch (error) {
      console.error('Error in handleJoinLeave:', error);
      Alert.alert('Action failed. Please try again.');
    }
  };

  const handleDeleteGame = async () => {
    if (!game || typeof id !== 'string') return;
    Alert.alert('Delete Game', 'Are you sure you want to delete this game?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteDoc(doc(db, 'games', id));
          router.replace('/');
        },
      },
    ]);
  };

  if (loading)
    return (
      <TView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="small" color={colors.primary} />
      </TView>
    );

  if (error) return <Text style={{ color: 'red', marginTop: 40 }}>{error}</Text>;
  if (!game) return null;

  // Derived values
  const maxPlayers = game.maxPlayers ?? 4;
  const startStr = game.startTime ? game.startTime.slice(11, 16) : '--:--';
  const endStr = game.endTime ? game.endTime.slice(11, 16) : '--:--';
  const spotsLeft = Math.max(0, maxPlayers - (game.players?.length ?? 0));
  const placeholderSpots =
    spotsLeft > 0 ? Array.from({ length: spotsLeft }, () => '... free spot') : [];

  const canStart = !game.started && (game.players?.length ?? 0) === maxPlayers && isJoined;
  const canScore = !!(game.started && game.teams && isJoined && !game.score);

  return (
    <Screen>
      <TScrollView contentContainerStyle={[styles.container, { paddingBottom: 120 }]}>
        <Button title="← Back" onPress={() => router.back()} variant="ghost" />

        <Text style={styles.title}>{game.name ?? 'Padel Game'}</Text>
        <Text style={styles.label}>📍 {game.club} – {game.location}</Text>
        <Text style={styles.label}>🗓️ {game.date}</Text>
        <Text style={styles.label}>🕒 {startStr} - {endStr}</Text>
        <Text style={styles.label}>👥 {(game.players?.length ?? 0)} / {maxPlayers} players</Text>
        {game.notes ? <Text style={styles.label}>📝 Notes: {game.notes}</Text> : null}

        <Text style={[styles.label, { marginTop: 16 }]}>Players:</Text>
        {(game.players ?? []).map((p) => (
          <Text key={p.uid} style={styles.item}>• {p.name} (ELO: {p.elo ?? 'n/a'})</Text>
        ))}
        {placeholderSpots.map((s, i) => (
          <Text key={`spot-${i}`} style={[styles.item, { opacity: 0.6 }]}>• {s}</Text>
        ))}

        {(game.reserves?.length ?? 0) > 0 && (
          <>
            <Text style={[styles.label, { marginTop: 16 }]}>Reserves:</Text>
            {(game.reserves ?? []).map((r) => (
              <Text key={r.uid} style={styles.item}>• {r.name} (ELO: {r.elo ?? 'n/a'})</Text>
            ))}
          </>
        )}

        {canStart && (
          <Button title="Start Game" onPress={() => setShowTeamModal(true)} variant="primary" style={{ marginTop: 24 }} />
        )}

        {canScore && (
          <Button title="Enter Score" onPress={() => setShowScoreModal(true)} variant="primary" style={{ marginTop: 12 }} />
        )}

        {session && playerProfile && (
          <Button
            title={isJoined || isReserve ? 'Leave Game' : 'Join Game'}
            onPress={handleJoinLeave}
            variant="primary"
            style={{ marginTop: 24 }}
          />
        )}

        {isCreator && (
          <Button title="Delete Game" onPress={handleDeleteGame} variant="danger" style={{ marginTop: 16 }} />
        )}
      </TScrollView>

      <AssignTeamsModal
        visible={showTeamModal}
        onClose={() => setShowTeamModal(false)}
        players={game.players ?? []}
        onConfirm={(team1, team2) => {
          const docRef = doc(db, 'games', game.id);
          const update: Partial<Game> = {
            started: true,
            status: 'in_progress',
            teams: { team1, team2 },
          };
          updateDoc(docRef, update);
          setGame({ ...game, ...update });
        }}
      />

      {game.teams && (
        <ScoreUpdateModal
          visible={showScoreModal}
          onClose={() => setShowScoreModal(false)}
          team1={game.teams.team1}
          team2={game.teams.team2}
          onConfirm={async (score) => {
            const update: Partial<Game> = {
              score,
              status: 'completed',
            };

            const docRef = doc(db, 'games', game.id);
            await updateDoc(docRef, update);
            setGame({ ...game, ...update });

            if (game.teams) {
              await applyEloUpdate(game.teams.team1, game.teams.team2, score);
            }

            setShowScoreModal(false);
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  item: {
    fontSize: 15,
    marginLeft: 8,
    marginBottom: 2,
  },
});
