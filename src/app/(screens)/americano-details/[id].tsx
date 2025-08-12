// src/app/(screens)/americano-details/[id].tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  collection,
  getDocs,
  runTransaction
} from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { AmericanoEvent, AmericanoPlayer } from '@/types/americano';
import { getAuth } from 'firebase/auth';

export default function AmericanoDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  // ----- hooks first -----
  const [event, setEvent] = useState<AmericanoEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin add-player modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [allPlayers, setAllPlayers] = useState<PlayerDoc[]>([]);
  const [search, setSearch] = useState('');

  // Theme colors to match your Game Details screen vibe
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');
  const cardColor = useThemeColor({}, 'card');

  useEffect(() => {
    const fetchEvent = async () => {
      if (typeof id !== 'string') return;

      try {
        const ref = doc(db, 'americanoEvents', id);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          setEvent({ id: snap.id, ...snap.data() } as AmericanoEvent);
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

  // Keep hooks above returns
  const filteredPlayers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return allPlayers;
    return allPlayers.filter(
      p =>
        p.name.toLowerCase().includes(term) ||
        p.uid.toLowerCase().includes(term)
    );
  }, [allPlayers, search]);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;
  if (error) return <Text style={{ color: 'red', marginTop: 40 }}>{error}</Text>;
  if (!event) return null;

  // Non-hook vars (safe now)
  const auth = getAuth();
  const uid = auth.currentUser?.uid;
  const isCreator = !!uid && uid === event.createdBy;

  // Sort players for display (similar to your game list vibe)
  const playersSorted = [...event.players].sort((a, b) => {
    if (b.elo !== a.elo) return b.elo - a.elo;
    return a.name.localeCompare(b.name);
  });

  const spotsLeft = event.maxPlayers - event.players.length;
  const placeholderSpots = Array.from({ length: Math.max(spotsLeft, 0) }, () => '... free spot');

  // Can start when creator, not started yet, and players are a multiple of 4 (>=4)
  const canStart =
    isCreator &&
    !event.started &&
    event.players.length >= 4 &&
    event.players.length % 4 === 0;

  // ----- Admin modal helpers -----
  type PlayerDoc = { uid: string; name: string; elo: number };

  const openAddModal = async () => {
    try {
      const snap = await getDocs(collection(db, 'players'));
      const list: PlayerDoc[] = snap.docs.map(d => {
        const data = d.data() as any;
        return {
          uid: d.id, // assuming doc id == auth uid (common)
          name: data.name ?? '(no name)',
          elo: Number(data.elo) || 0,
        };
      });
      setAllPlayers(list);
      setShowAddModal(true);
    } catch (e) {
      console.error('Load players failed:', e);
      Alert.alert('Error', 'Could not load players list.');
    }
  };

  const alreadyInEvent = (p: PlayerDoc) => event.players.some(ep => ep.uid === p.uid);

  const addPlayerToEvent = async (p: PlayerDoc) => {
    if (alreadyInEvent(p)) {
      Alert.alert('Info', `${p.name} is already in this event.`);
      return;
    }

    const ref = doc(db, 'americanoEvents', event.id);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error('Event missing');
        const data = snap.data() as AmericanoEvent;

        const players = [...data.players];
        const reserves = [...(data.reserves || [])];

        const newPlayer: AmericanoPlayer = {
          uid: p.uid,
          name: p.name,
          elo: p.elo,
          gamesWon: 0,
          gamesLost: 0,
          courtHistory: [],
        };

        const isAlreadyInPlayers = players.some(x => x.uid === p.uid);
        const isAlreadyInReserves = reserves.some(x => x.uid === p.uid);
        if (isAlreadyInPlayers || isAlreadyInReserves) return;

        if (players.length < data.maxPlayers) {
          players.push(newPlayer);
        } else {
          reserves.push(newPlayer);
        }

        tx.update(ref, { players, reserves });
      });

      // refresh
      const fresh = await getDoc(ref);
      setEvent({ id: fresh.id, ...(fresh.data() as any) });
      Alert.alert('Added', `${p.name} ${event.players.length < event.maxPlayers ? 'joined' : 'was added to reserves'}.`);
    } catch (e) {
      console.error('Add player failed:', e);
      Alert.alert('Error', 'Failed to add player. Check permissions.');
    }
  };

  const handleJoinLeave = async () => {
    if (!uid) return Alert.alert('Not signed in');

    const ref = doc(db, 'americanoEvents', event.id);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error('Event missing');
        const data = snap.data() as AmericanoEvent;

        const players = [...data.players];
        const reserves = [...(data.reserves || [])];

        const inPlayers = players.find(x => x.uid === uid);
        const inReserves = reserves.find(x => x.uid === uid);

        // Load user profile to build AmericanoPlayer if needed
        const profileSnap = await tx.get(doc(db, 'players', uid));
        if (!profileSnap.exists()) throw new Error('Complete your player profile first.');
        const prof = profileSnap.data() as any;
        const me: AmericanoPlayer = {
          uid,
          name: prof.name ?? 'Unknown',
          elo: Number(prof.elo) || 0,
          gamesWon: 0,
          gamesLost: 0,
          courtHistory: [],
        };

        if (inPlayers || inReserves) {
          // LEAVE: remove from players/reserves
          const newPlayers = players.filter(p => p.uid !== uid);
          const newReserves = reserves.filter(p => p.uid !== uid);

          // Auto-promote first reserve if there is space and someone left players
          if (inPlayers && newPlayers.length < data.maxPlayers && newReserves.length > 0) {
            const promoted = newReserves.shift()!;
            newPlayers.push(promoted);
          }
          tx.update(ref, { players: newPlayers, reserves: newReserves });
        } else {
          // JOIN: go to players if space, else reserves
          if (players.length < data.maxPlayers) {
            tx.update(ref, { players: [...players, me] });
          } else {
            tx.update(ref, { reserves: [...reserves, me] });
          }
        }
      });

      // refresh
      const fresh = await getDoc(ref);
      setEvent({ id: fresh.id, ...(fresh.data() as any) });
    } catch (e: any) {
      console.error('Join/Leave failed:', e);
      Alert.alert('Error', e?.message ?? 'Action failed. Please try again.');
    }
  };

  // NEW: Admin remove player (with auto-promote)
  const removePlayerFromEvent = async (playerUid: string) => {
    const ref = doc(db, 'americanoEvents', event.id);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error('Event missing');
        const data = snap.data() as AmericanoEvent;

        const players = [...data.players];
        const reserves = [...(data.reserves ?? [])];

        const newPlayers = players.filter(p => p.uid !== playerUid);
        let newReserves = reserves;

        // auto-promote first reserve if there's now a free spot
        if (newPlayers.length < data.maxPlayers && newReserves.length > 0) {
          const promoted = newReserves.shift()!;
          newPlayers.push(promoted);
        }

        tx.update(ref, { players: newPlayers, reserves: newReserves });
      });

      // refresh local
      const fresh = await getDoc(ref);
      setEvent({ id: fresh.id, ...(fresh.data() as any) });
    } catch (e: any) {
      console.error('Remove player failed:', e);
      Alert.alert('Error', e?.message ?? 'Failed to remove player.');
    }
  };

  // NEW: Start event (navigate to Phase 1; your Phase 1 screen will generate courts if empty)
  const startEvent = async () => {
    if (!isCreator) return;
    try {
      const ref = doc(db, 'americanoEvents', event.id);
      await updateDoc(ref, {
        started: true,
        phase: 1,
        phaseStatus: 'in_progress',
      });
      // Navigate to your Phase 1 screen (adjust path if yours differs)
      router.push({
        // pathname: '/(protected)/app-screens/americano-phase-1',
        pathname: '/(screens)/americano-phase-1/[id]',
        params: { id: event.id },
      });
    } catch (e) {
      console.error('Start event failed:', e);
      Alert.alert('Error', 'Failed to start event.');
    }
  };

  const openCurrentPhase = () => {
    if (!event) return;

    switch (event.phase) {
      case 1:
        router.push({ pathname: '/(screens)/americano-phase-1/[id]', params: { id: event.id } });
        break;
      case 2:
        router.push({ pathname: '/(screens)/americano-phase-2/[id]', params: { id: event.id } });
        break;
      case 3:
        router.push({ pathname: '/(screens)/americano-phase-3/[id]', params: { id: event.id } });
        break;
      case 4: // final set
        router.push({ pathname: '/(screens)/americano-final/[id]', params: { id: event.id } });
        break;
      default:
        // fallback: go to phase 1
        router.push({ pathname: '/(screens)/americano-phase-1/[id]', params: { id: event.id } });
        break;
    }
  };


  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.container, { backgroundColor, paddingBottom: 120 }]}
      >
        <Pressable onPress={() => router.back()} style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 16 }}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>{event.name ?? 'Americano Event'}</Text>
        <Text style={styles.label}>📍 {event.club} – {event.location}</Text>
        <Text style={styles.label}>🗓️ {event.date}</Text>
        <Text style={styles.label}>
          🕒 {event.startTime ? event.startTime.slice(11, 16) : '—'}
        </Text>
        <Text style={styles.label}>👥 {event.players.length} / {event.maxPlayers} players</Text>
        <Text style={styles.label}>🎾 Courts: {event.courts.length}</Text>
        <Text style={styles.label}>🚦 Phase: {event.phase} ({event.phaseStatus})</Text>

        <Text style={[styles.label, { marginTop: 16 }]}>Players:</Text>
        {playersSorted.map(p => (
          <View key={p.uid} style={styles.playerRowWrap}>
            <Text style={styles.item}>
              • {p.name} (ELO: {p.elo ?? 'n/a'})
            </Text>
            {isCreator && (
              <Pressable
                onPress={() => removePlayerFromEvent(p.uid)}
                style={styles.removeBtn}
              >
                <Text style={styles.removeBtnText}>Remove</Text>
              </Pressable>
            )}
          </View>
        ))}
        {placeholderSpots.map((s, i) => (
          <Text key={`spot-${i}`} style={[styles.item, { opacity: 0.5 }]}>
            • {s}
          </Text>
        ))}

        {(event.reserves ?? []).length > 0 && (
          <>
            <Text style={[styles.label, { marginTop: 16 }]}>Reserves:</Text>
            {(event.reserves ?? []).map(r => (
              <Text key={r.uid} style={styles.item}>
                • {r.name} (ELO: {r.elo ?? 'n/a'})
              </Text>
            ))}
          </>
        )}

        {/* Join / Leave for current user */}
        {uid && (
          <Pressable onPress={handleJoinLeave} style={styles.joinBtn}>
            <Text style={styles.joinBtnText}>
              {event.players.some(p => p.uid === uid) || (event.reserves || []).some(r => r.uid === uid)
                ? 'Leave Event'
                : 'Join Event'}
            </Text>
          </Pressable>
        )}

        {/* If event already started, show a quick access button to the current phase */}
        {event.started && !event.finished && (
          <Pressable onPress={openCurrentPhase} style={[styles.joinBtn, { backgroundColor: '#222', marginTop: 12 }]}>
            <Text style={styles.joinBtnText}>Open Phase {event.phase}</Text>
          </Pressable>
        )}

        {/* Admin-only controls */}
        {isCreator && (
          <>
            {canStart && (
              <Pressable onPress={startEvent} style={[styles.joinBtn, { backgroundColor: '#222', marginTop: 12 }]}>
                <Text style={styles.joinBtnText}>Start Americano</Text>
              </Pressable>
            )}
            <Pressable onPress={openAddModal} style={[styles.joinBtn, { marginTop: 12 }]}>
              <Text style={styles.joinBtnText}>➕ Add Player</Text>
            </Pressable>
          </>
        )}
      </ScrollView>

      {/* Add Player Modal (themed) */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
        transparent
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: cardColor, borderColor }]}>
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 8, color: textColor }}>
              Add Player
            </Text>

            <TextInput
              placeholder="Search by name or UID"
              placeholderTextColor={borderColor as string}
              value={search}
              onChangeText={setSearch}
              style={[
                styles.searchInput,
                { borderColor, color: textColor, backgroundColor },
              ]}
            />

            <FlatList
              data={filteredPlayers}
              keyExtractor={(item) => item.uid}
              style={{ maxHeight: 360, marginTop: 8 }}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item }) => {
                const disabled = alreadyInEvent(item);
                return (
                  <Pressable
                    disabled={disabled}
                    onPress={() => addPlayerToEvent(item)}
                    style={[
                      styles.playerPickRow,
                      { backgroundColor, borderColor },
                      disabled && { opacity: 0.5 },
                    ]}
                  >
                    <Text style={{ fontSize: 16, color: textColor }}>
                      {item.name} • Elo {item.elo} {disabled ? '(already added)' : ''}
                    </Text>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={{ marginTop: 12, color: textColor }}>No players found.</Text>
              }
            />

            <Pressable onPress={() => setShowAddModal(false)} style={[styles.joinBtn, { marginTop: 16 }]}>
              <Text style={styles.joinBtnText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  playerRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  removeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#b72e2e',
  },
  removeBtnText: {
    color: '#fff',
    fontWeight: '600',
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

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  playerPickRow: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
});
