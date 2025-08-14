// src/app/(screens)/americano-details/[id].tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  StyleSheet,
  Alert,
  Modal,
  TextInput,
  FlatList,
  Platform,
  View as RNView,
} from 'react-native';
import { Text, View as TView, ScrollView as TScrollView } from '@/components/Themed';
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  runTransaction,
} from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { AmericanoEvent, AmericanoPlayer } from '@/types/americano';
import { getAuth } from 'firebase/auth';
import { useTheme } from '@react-navigation/native';
import Button from '@/components/ui/Button';

// Define before useState to avoid TS errors
type PlayerDoc = { uid: string; name: string; elo: number };

// ────────────────────────────────────────────────────────────────────────────────
// Final standings helpers (inline so you don't need new files)
// ────────────────────────────────────────────────────────────────────────────────
type StandingRow = {
  name: string;
  mp: number;      // matches played
  gf: number;      // games for
  ga: number;      // games against
  gd: number;      // gf - ga
};

function computeStandingsFromCourts(courts: AmericanoEvent['courts'] | undefined): Record<string, StandingRow> {
  const table: Record<string, StandingRow> = {};
  if (!courts?.length) return table;

  const add = (name: string, gf: number, ga: number) => {
    const row = table[name] ?? { name, mp: 0, gf: 0, ga: 0, gd: 0 };
    row.mp += 1;
    row.gf += gf;
    row.ga += ga;
    row.gd = row.gf - row.ga;
    table[name] = row;
  };

  for (const court of courts) {
    for (const m of court.matches) {
      if (m.scoreTeam1 == null || m.scoreTeam2 == null) continue;
      const [a, b, c, d] = m.players;
      const s1 = m.scoreTeam1!;
      const s2 = m.scoreTeam2!;
      add(a, s1, s2);
      add(b, s1, s2);
      add(c, s2, s1);
      add(d, s2, s1);
    }
  }
  return table;
}

function mergeStandingTables(...tables: Array<Record<string, StandingRow>>): Record<string, StandingRow> {
  const out: Record<string, StandingRow> = {};
  for (const t of tables) {
    for (const [name, r] of Object.entries(t)) {
      const row = out[name] ?? { name, mp: 0, gf: 0, ga: 0, gd: 0 };
      row.mp += r.mp;
      row.gf += r.gf;
      row.ga += r.ga;
      row.gd = row.gf - row.ga;
      out[name] = row;
    }
  }
  return out;
}

function sortStandings(
  table: Record<string, StandingRow>,
  eloByName: Record<string, number>
): StandingRow[] {
  const rows = Object.values(table);
  rows.sort((x, y) => {
    // 1) GF (more is better)
    if (x.gf !== y.gf) return y.gf - x.gf;
    // 2) GD (more is better)
    if (x.gd !== y.gd) return y.gd - x.gd;
    // 3) Higher Elo
    const ex = eloByName[x.name] ?? 0;
    const ey = eloByName[y.name] ?? 0;
    if (ex !== ey) return ey - ex;
    // 4) Name
    return x.name.localeCompare(y.name);
  });
  return rows;
}

// ────────────────────────────────────────────────────────────────────────────────

export default function AmericanoDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { colors } = useTheme();

  // ----- state -----
  const [event, setEvent] = useState<AmericanoEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [allPlayers, setAllPlayers] = useState<PlayerDoc[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchEvent = async () => {
      if (typeof id !== 'string') {
        setLoading(false);
        return;
      }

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

  const filteredPlayers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return allPlayers;
    return allPlayers.filter(
      (p) => p.name.toLowerCase().includes(term) || p.uid.toLowerCase().includes(term)
    );
  }, [allPlayers, search]);

  if (loading)
    return (
      <TView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="small" color={colors.primary} />
      </TView>
    );

  if (error) return <Text style={{ color: 'red', marginTop: 40 }}>{error}</Text>;
  if (!event) return null;

  // Non-hook vars
  const auth = getAuth();
  const uid = auth.currentUser?.uid;
  const isCreator = !!uid && uid === event.createdBy;

  const playersSorted = [...event.players].sort((a, b) =>
    b.elo !== a.elo ? b.elo - a.elo : a.name.localeCompare(b.name)
  );

  const spotsLeft = Math.max(0, event.maxPlayers - event.players.length);
  const placeholderSpots = Array.from({ length: spotsLeft }, () => '... free spot');

  // Can start when creator, not started yet, and players are a multiple of 4 (>=4)
  const canStart =
    isCreator && !event.started && event.players.length >= 4 && event.players.length % 4 === 0;

  // ----- Admin modal helpers -----
  const openAddModal = async () => {
    try {
      const snap = await getDocs(collection(db, 'players'));
      const list: PlayerDoc[] = snap.docs.map((d) => {
        const data = d.data() as any;
        return {
          uid: d.id, // doc id == auth uid (assumed)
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

  const alreadyInEvent = (p: PlayerDoc) =>
    event.players.some((ep) => ep.uid === p.uid) ||
    (event.reserves ?? []).some((ep) => ep.uid === p.uid);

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

        if (players.some((x) => x.uid === p.uid) || reserves.some((x) => x.uid === p.uid)) return;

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
      Alert.alert(
        'Added',
        `${p.name} ${event.players.length < event.maxPlayers ? 'joined' : 'was added to reserves'}.`
      );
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

        const inPlayers = players.find((x) => x.uid === uid);
        const inReserves = reserves.find((x) => x.uid === uid);

        if (inPlayers || inReserves) {
          // LEAVE
          const newPlayers = players.filter((p) => p.uid !== uid);
          const newReserves = reserves.filter((p) => p.uid !== uid);

          // Auto-promote first reserve if a player left and there is space
          if (inPlayers && newPlayers.length < data.maxPlayers && newReserves.length > 0) {
            const promoted = newReserves.shift()!;
            newPlayers.push(promoted);
          }
          tx.update(ref, { players: newPlayers, reserves: newReserves });
        } else {
          // JOIN: load profile to build AmericanoPlayer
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

  const removePlayerFromEvent = async (playerUid: string) => {
    const ref = doc(db, 'americanoEvents', event.id);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error('Event missing');
        const data = snap.data() as AmericanoEvent;

        const players = [...data.players];
        const reserves = [...(data.reserves ?? [])];

        const newPlayers = players.filter((p) => p.uid !== playerUid);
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

  const startEvent = async () => {
    if (!isCreator) return;
    try {
      const ref = doc(db, 'americanoEvents', event.id);
      await updateDoc(ref, {
        started: true,
        phase: 1,
        phaseStatus: 'in_progress',
      });
      router.push({ pathname: '/(screens)/americano-phase-1/[id]', params: { id: event.id } });
    } catch (e) {
      console.error('Start event failed:', e);
      Alert.alert('Error', 'Failed to start event.');
    }
  };

  const openCurrentPhase = () => {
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
      case 4:
        router.push({ pathname: '/(screens)/americano-final/[id]', params: { id: event.id } });
        break;
      default:
        router.push({ pathname: '/(screens)/americano-phase-1/[id]', params: { id: event.id } });
        break;
    }
  };

  const isUserInEvent =
    !!uid &&
    (event.players.some((p) => p.uid === uid) || (event.reserves ?? []).some((r) => r.uid === uid));

  // ────────────────────────────────────────────────────────────────────────────
  // FINAL STANDINGS VIEW (event.finished)
  // ────────────────────────────────────────────────────────────────────────────
  if (event.finished) {
    // Build elo map for sorting ties
    const eloByName = Object.fromEntries(event.players.map((p) => [p.name, p.elo]));

    // Prefer computing from snapshots for MP/GF/GA/GD
    const p1 = computeStandingsFromCourts((event as any)._phase1Courts);
    const p2 = computeStandingsFromCourts((event as any)._phase2Courts);
    const p3 = computeStandingsFromCourts((event as any)._phase3Courts);
    const pf = computeStandingsFromCourts((event as any)._finalCourts);

    const merged = mergeStandingTables(p1, p2, p3, pf);
    const rows = sortStandings(merged, eloByName);

    return (
      <Screen>
        <TScrollView contentContainerStyle={[styles.container, { paddingBottom: 120 }]}>
          <Button title="← Back" onPress={() => router.back()} variant="ghost" />

          <Text style={styles.title}>{event.name ?? 'Americano Event'}</Text>
          <Text style={styles.label}>📍 {event.club} – {event.location}</Text>
          <Text style={styles.label}>🗓️ {event.date}</Text>
          <Text style={[styles.label, { marginTop: 16, fontSize: 18, fontWeight: '700' }]}>
            🏆 Final Standings
          </Text>

          {/* Standings Table */}
          <TView style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 10,
            overflow: 'hidden',
            marginTop: 8,
          }}>
            {/* Header */}
            <RNView style={{ flexDirection: 'row', padding: 10, borderBottomWidth: 1, borderColor: colors.border }}>
              <Text style={{ flex: 0.7, fontWeight: '700' }}>#</Text>
              <Text style={{ flex: 3, fontWeight: '700' }}>Player</Text>
              <Text style={{ flex: 1, textAlign: 'right', fontWeight: '700' }}>MP</Text>
              <Text style={{ flex: 1, textAlign: 'right', fontWeight: '700' }}>GF</Text>
              <Text style={{ flex: 1, textAlign: 'right', fontWeight: '700' }}>GA</Text>
              <Text style={{ flex: 1, textAlign: 'right', fontWeight: '700' }}>GD</Text>
            </RNView>

            {rows.map((r, idx) => (
              <RNView
                key={r.name}
                style={{ flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 10, borderTopWidth: idx === 0 ? 0 : 1, borderColor: colors.border }}
              >
                <Text style={{ flex: 0.7 }}>{idx + 1}</Text>
                <Text style={{ flex: 3 }}>{r.name}</Text>
                <Text style={{ flex: 1, textAlign: 'right' }}>{r.mp}</Text>
                <Text style={{ flex: 1, textAlign: 'right' }}>{r.gf}</Text>
                <Text style={{ flex: 1, textAlign: 'right' }}>{r.ga}</Text>
                <Text style={{ flex: 1, textAlign: 'right' }}>{r.gd}</Text>
              </RNView>
            ))}
          </TView>

          {/* Optional: open the final set screen to review matches */}
          <Button
            title="Review Final Set"
            onPress={() => router.push({ pathname: '/(screens)/americano-final/[id]', params: { id: event.id } })}
            variant="secondary"
            style={{ marginTop: 16 }}
          />
        </TScrollView>
      </Screen>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  // DEFAULT (not finished): your existing management view
  // ────────────────────────────────────────────────────────────────────────────
  return (
    <Screen>
      <TScrollView contentContainerStyle={[styles.container, { paddingBottom: 120 }]}>
        <Button title="← Back" onPress={() => router.back()} variant="ghost" />

        <Text style={styles.title}>{event.name ?? 'Americano Event'}</Text>
        <Text style={styles.label}>📍 {event.club} – {event.location}</Text>
        <Text style={styles.label}>🗓️ {event.date}</Text>
        <Text style={styles.label}>🕒 {event.startTime ? event.startTime.slice(11, 16) : '—'}</Text>
        <Text style={styles.label}>👥 {event.players.length} / {event.maxPlayers} players</Text>
        <Text style={styles.label}>🎾 Courts: {event.courts.length}</Text>
        <Text style={styles.label}>🚦 Phase: {event.phase} ({event.phaseStatus})</Text>

        <Text style={[styles.label, { marginTop: 16 }]}>Players:</Text>
        {playersSorted.map((p) => (
          <TView key={p.uid} style={styles.playerRowWrap}>
            <Text style={styles.item}>• {p.name} (ELO: {p.elo ?? 'n/a'})</Text>

            {/* Admin-only remove */}
            {isCreator && (
              <Button
                title="Remove"
                onPress={() => removePlayerFromEvent(p.uid)}
                variant="danger"
                size="sm"
              />
            )}
          </TView>
        ))}
        {placeholderSpots.map((s, i) => (
          <Text key={`spot-${i}`} style={[styles.item, { opacity: 0.6 }]}>• {s}</Text>
        ))}

        {(event.reserves ?? []).length > 0 && (
          <>
            <Text style={[styles.label, { marginTop: 16 }]}>Reserves:</Text>
            {(event.reserves ?? []).map((r) => (
              <Text key={r.uid} style={styles.item}>• {r.name} (ELO: {r.elo ?? 'n/a'})</Text>
            ))}
          </>
        )}

        {/* Join / Leave for current user */}
        {!!uid && (
          <Button
            title={isUserInEvent ? 'Leave Event' : 'Join Event'}
            onPress={handleJoinLeave}
            style={{ marginTop: 24 }}
          />
        )}

        {/* If event already started, quick access to current phase */}
        {event.started && !event.finished && (
          <Button
            title={`Open Phase ${event.phase}`}
            onPress={openCurrentPhase}
            style={{ marginTop: 12 }}
          />
        )}

        {/* Admin-only controls */}
        {isCreator && (
          <>
            {canStart && (
              <Button
                title="Start Americano"
                onPress={startEvent}
                style={{ marginTop: 12 }}
              />
            )}
            <Button
              title="➕ Add Player"
              onPress={openAddModal}
              variant="secondary"
              style={{ marginTop: 12 }}
            />
          </>
        )}
      </TScrollView>

      {/* Add Player Modal (themed) */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
        transparent
      >
        <TView style={styles.modalBackdrop}>
          <TView
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={{ fontSize: 18, fontWeight: '600', marginBottom: 8 }}>
              Add Player
            </Text>

            <TextInput
              placeholder="Search by name or UID"
              placeholderTextColor={colors.border}
              value={search}
              onChangeText={setSearch}
              style={[
                styles.searchInput,
                {
                  borderColor: colors.border,
                  color: colors.text,
                  backgroundColor: colors.background,
                },
              ]}
            />

            <FlatList
              data={filteredPlayers}
              keyExtractor={(item) => item.uid}
              style={{ maxHeight: 360, marginTop: 8 }}
              ItemSeparatorComponent={() => <TView style={{ height: 8 }} />}
              renderItem={({ item }) => {
                const disabled = alreadyInEvent(item);
                return (
                  <Button
                    title={`${item.name} • Elo ${item.elo}${disabled ? ' (already added)' : ''}`}
                    onPress={() => addPlayerToEvent(item)}
                    disabled={disabled}
                    variant="outline"
                    style={{ alignSelf: 'stretch' }}
                  />
                );
              }}
              ListEmptyComponent={
                <Text style={{ marginTop: 12 }}>No players found.</Text>
              }
            />

            <Button
              title="Close"
              onPress={() => setShowAddModal(false)}
              variant="ghost"
              style={{ marginTop: 16 }}
            />
          </TView>
        </TView>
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
    gap: 12,
    marginVertical: 4,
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
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
  },
});
