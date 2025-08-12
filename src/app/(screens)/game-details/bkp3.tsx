// src/app/(screens)/game-details/[id].tsx
import React, { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, StyleSheet, Pressable, Alert, ScrollView } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Game, PlayerInfo } from '@/types/game';
import { useSession } from '@/ctx';
import Screen from '@/components/layout/Screen';
import AssignTeamsModal from '@/components/modals/AssignTeamsModal';
import ScoreUpdateModal from '@/components/modals/ScoreUpdateModal';
import { updateElo } from '@/utils/updateElo';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { session, playerProfile } = useSession();
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const backgroundColor = useThemeColor({}, 'background');

  const isJoined = game?.players.some(p => p.uid === session);
  const isReserve = game?.reserves.some(p => p.uid === session);
  const isCreator = session && game?.createdBy === session;

  useEffect(() => {
    const fetchGame = async () => {
      if (typeof id !== 'string') return;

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
      const isPlayer = game.players.some(p => p.uid === playerProfile.uid);
      const isReserve = game.reserves.some(p => p.uid === playerProfile.uid);

      let updatedPlayers = [...game.players];
      let updatedReserves = [...game.reserves];

      if (isPlayer || isReserve) {
        updatedPlayers = updatedPlayers.filter(p => p.uid !== playerProfile.uid);
        updatedReserves = updatedReserves.filter(p => p.uid !== playerProfile.uid);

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
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deleteDoc(doc(db, 'games', id));
          router.replace('/');
        }
      }
    ]);
  };

  const handleCancelGame = async () => {
    if (!game || typeof id !== 'string') return;

    const performCancel = async () => {
      try {
        const docRef = doc(db, 'games', game.id);
        const update: Partial<Game> = {
          started: false,
          status: 'open',
          teams: undefined,
        };
        await updateDoc(docRef, update);
        setGame({ ...game, ...update });
      } catch (err) {
        console.error('Failed to cancel game:', err);
        Alert.alert('Error', 'Failed to cancel the game. Please try again.');
      }
    };

    Alert.alert('Cancel Game', 'Do you want to cancel the game and return to setup?', [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', style: 'destructive', onPress: () => performCancel() },
    ]);
  };


  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (error) return <Text style={{ color: 'red', marginTop: 40 }}>{error}</Text>;
  if (!game) return null;

  const spotsLeft = game.maxPlayers - game.players.length;
  const placeholderSpots = Array.from({ length: spotsLeft }, () => '... free spot');

  const canStart = !game.started && game.players.length === 4 && isJoined;
  const canScore = game.started && game.teams && isJoined;

  return (
    <Screen>
      <ScrollView contentContainerStyle={[styles.container, { backgroundColor, paddingBottom: 120 }]}>
        <Pressable onPress={() => router.back()} style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 16 }}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>{game.name ?? 'Padel Game'}</Text>
        <Text style={styles.label}>📍 {game.club} – {game.location}</Text>
        <Text style={styles.label}>🗓️ {game.date}</Text>
        <Text style={styles.label}>🕒 {game.startTime.slice(11, 16)} - {game.endTime.slice(11, 16)}</Text>
        <Text style={styles.label}>👥 {game.players.length} / {game.maxPlayers} players</Text>
        {game.notes ? <Text style={styles.label}>📝 Notes: {game.notes}</Text> : null}

        <Text style={[styles.label, { marginTop: 16 }]}>Players:</Text>
        {game.players.map(p => (
          <Text key={p.uid} style={styles.item}>• {p.name} (ELO: {p.elo ?? 'n/a'})</Text>
        ))}
        {placeholderSpots.map((s, i) => (
          <Text key={`spot-${i}`} style={[styles.item, { opacity: 0.5 }]}>• {s}</Text>
        ))}

        {game.reserves.length > 0 && (
          <>
            <Text style={[styles.label, { marginTop: 16 }]}>Reserves:</Text>
            {game.reserves.map(r => (
              <Text key={r.uid} style={styles.item}>• {r.name} (ELO: {r.elo ?? 'n/a'})</Text>
            ))}
          </>
        )}

        {canStart && (
          <Pressable onPress={() => setShowTeamModal(true)} style={[styles.joinBtn, { backgroundColor: '#222' }]}>
            <Text style={styles.joinBtnText}>Start Game</Text>
          </Pressable>
        )}

        {canScore && (
          <Pressable onPress={() => setShowScoreModal(true)} style={[styles.joinBtn, { backgroundColor: 'green', marginTop: 12 }]}>
            <Text style={styles.joinBtnText}>Enter Score</Text>
          </Pressable>
        )}

{/*         {isCreator && game.started && !game.score && (
          <Pressable
            onPress={handleCancelGame}
            style={[styles.joinBtn, { backgroundColor: '#d97706', marginTop: 12 }]}
          >
            <Text style={styles.joinBtnText}>Cancel Game</Text>
          </Pressable>
        )} */}

        {session && playerProfile && (
          <Pressable onPress={handleJoinLeave} style={styles.joinBtn}>
            <Text style={styles.joinBtnText}>{isJoined || isReserve ? 'Leave Game' : 'Join Game'}</Text>
          </Pressable>
        )}

        {isCreator && (
          <Pressable onPress={handleDeleteGame} style={[styles.joinBtn, { backgroundColor: 'red', marginTop: 16 }]}>
            <Text style={styles.joinBtnText}>Delete Game</Text>
          </Pressable>
        )}
      </ScrollView>

      <AssignTeamsModal
        visible={showTeamModal}
        onClose={() => setShowTeamModal(false)}
        players={game.players}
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
          onConfirm={() => { }}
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
  joinBtn: {
    marginTop: 24,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#2e78b7',
    alignItems: 'center',
  },
  joinBtnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
