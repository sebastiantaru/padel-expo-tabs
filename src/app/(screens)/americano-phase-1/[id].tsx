// src\app\(screens)\americano-phase-1\[id].tsx
import React, { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    ActivityIndicator,
    StyleSheet,
    Pressable,
    Alert,
    ScrollView,
    TextInput,
    View as RNView,
} from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import Screen from '@/components/layout/Screen';
import { AmericanoEvent, AmericanoPlayer } from '@/types/americano';

type Court = AmericanoEvent['courts'][number];
type Match = Court['matches'][number];

export const screenOptions = {
    title: 'Americano • Phase 1',
    headerShown: true,
    headerTitleAlign: 'center',
};

export default function AmericanoPhase1Screen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const [event, setEvent] = useState<AmericanoEvent | null>(null);
    const [loading, setLoading] = useState(true);
    const [scores, setScores] = useState<Record<string, { s1: string; s2: string }>>({});
    const bg = useThemeColor({}, 'background');
    const border = useThemeColor({}, 'border');
    const text = useThemeColor({}, 'text');
    const primary = useThemeColor({}, 'tint');

    useEffect(() => {
        const run = async () => {
            if (typeof id !== 'string') return;

            try {
                const ref = doc(db, 'americanoEvents', id);
                const snap = await getDoc(ref);
                if (!snap.exists()) throw new Error('Event not found');

                const data = { id: snap.id, ...(snap.data() as Omit<AmericanoEvent, 'id'>) } as AmericanoEvent;

                // If event is started and no courts yet, generate courts by Elo (4 per court)
                if (data.started && data.courts.length === 0) {
                    const courts = generateCourtsByElo(data.players);
                    await updateDoc(ref, { courts });
                    data.courts = courts;
                }

                setEvent(data);
            } catch (e) {
                console.error(e);
                Alert.alert('Error', 'Failed to load Phase 1.');
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [id]);

    const allScoresEntered = useMemo(() => {
        if (!event) return false;
        return event.courts.length > 0 && event.courts.every(c =>
            c.matches.every(m => m.scoreTeam1 !== null && m.scoreTeam2 !== null)
        );
    }, [event]);

    const onChangeScore = (courtIdx: number, matchIdx: number, team: 1 | 2, val: string) => {
        const key = `${courtIdx}-${matchIdx}`;
        setScores(prev => ({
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
            // immutably update just the edited match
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
                _phase1Courts: updatedCourts, // keep snapshot for final totals
            });

            setEvent({ ...event, courts: updatedCourts });
        } catch (e) {
            console.error('submitScore', e);
            Alert.alert('Error', 'Failed to submit score.');
        }
    };


    // === Phase 2 transition ===

    // 1) Compute performance (per player total games won - lost)
    function computePerformance(ev: AmericanoEvent): Record<string, number> {
        const perf: Record<string, number> = {};
        for (const court of ev.courts) {
            for (const m of court.matches) {
                const [a, b, c, d] = m.players;
                const s1 = m.scoreTeam1 ?? 0;
                const s2 = m.scoreTeam2 ?? 0;
                // team1 players
                for (const name of [a, b]) perf[name] = (perf[name] ?? 0) + (s1 - s2);
                // team2 players
                for (const name of [c, d]) perf[name] = (perf[name] ?? 0) + (s2 - s1);
            }
        }
        return perf;
    }

    type PlayerPerf = { name: string; elo: number; total: number };

    const cmpPlayer = (x: PlayerPerf, y: PlayerPerf) => {
        if (x.total !== y.total) return y.total - x.total; // better first
        if (x.elo !== y.elo) return y.elo - x.elo;
        return x.name.localeCompare(y.name);
    };

    function makePhase2Courts(ev: AmericanoEvent): AmericanoEvent['courts'] {
        const perf = computePerformance(ev);
        // Build groups from Phase 1 courts (unique players per court)
        const byName: Record<string, AmericanoPlayer> = {};
        ev.players.forEach(p => { byName[p.name] = p; });

        const groups: PlayerPerf[][] = ev.courts.map(c => {
            const set = new Set<string>();
            c.matches.forEach(m => m.players.forEach(p => set.add(p)));
            return Array.from(set).map(name => ({
                name,
                elo: byName[name]?.elo ?? 0,
                total: perf[name] ?? 0,
            }));
        });

        // Apply one redistribution round:
        // group 1 (highest): send lowest down
        // group N (lowest):  send highest up
        // middle groups:     send lowest down + highest up
        const n = groups.length;
        const next = groups.map(g => [...g]);
        const sendDown: (PlayerPerf | null)[] = Array(n).fill(null);
        const sendUp: (PlayerPerf | null)[] = Array(n).fill(null);

        for (let i = 0; i < n; i++) {
            const sorted = [...next[i]].sort(cmpPlayer); // best→worst
            if (sorted.length === 0) continue;
            const best = sorted[0];
            const worst = sorted[sorted.length - 1];
            if (i === 0) {
                sendDown[i] = worst;
            } else if (i === n - 1) {
                sendUp[i] = best;
            } else {
                sendDown[i] = worst;
                sendUp[i] = best;
            }
        }

        // remove selected from origin
        for (let i = 0; i < n; i++) {
            if (sendDown[i]) next[i] = next[i].filter(p => p !== sendDown[i]);
            if (sendUp[i]) next[i] = next[i].filter(p => p !== sendUp[i]);
        }
        // add to neighbors
        for (let i = 0; i < n; i++) {
            if (sendDown[i] && i + 1 < n) next[i + 1].push(sendDown[i]!);
            if (sendUp[i] && i - 1 >= 0) next[i - 1].push(sendUp[i]!);
        }

        // Build courts (take top 4 per court, deterministic)
        return next.map((grp, idx) => {
            const four = grp.sort(cmpPlayer).slice(0, 4).map(p => p.name);
            const matches: Match[] = [
                { players: [four[0], four[1], four[2], four[3]], scoreTeam1: null, scoreTeam2: null },
                { players: [four[0], four[2], four[1], four[3]], scoreTeam1: null, scoreTeam2: null },
                { players: [four[0], four[3], four[1], four[2]], scoreTeam1: null, scoreTeam2: null },
            ];
            return { courtNumber: idx + 1, matches };
        });
    }

    const proceedToPhase2 = async () => {
        if (!event) return;
        if (!allScoresEntered) {
            return Alert.alert('Incomplete', 'Enter all Phase 1 scores first.');
        }
        try {
            const newCourts = makePhase2Courts(event);
            const ref = doc(db, 'americanoEvents', event.id);
            await updateDoc(ref, {
                courts: newCourts,
                phase: 2,
                phaseStatus: 'in_progress',
            });
            router.push({ pathname: '/(screens)/americano-phase-2/[id]', params: { id: event.id } });
        } catch (e) {
            console.error('proceedToPhase2', e);
            Alert.alert('Error', 'Failed to generate Phase 2.');
        }
    };

    if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;
    if (!event) return null;

    return (
        <Screen>
            <ScrollView
                contentContainerStyle={[styles.container, { backgroundColor: bg, paddingBottom: 160 }]}
            >
                <Pressable onPress={() => router.back()} style={{ marginBottom: 12 }}>
                    <Text style={{ fontSize: 16 }}>← Back</Text>
                </Pressable>

                <Text style={styles.title}>Phase 1 — {event.club}</Text>
                <Text style={styles.label}>Players: {event.players.length}</Text>

                {event.courts.length === 0 && (
                    <Text style={[styles.label, { marginTop: 8 }]}>
                        Courts will appear after you press “Start Americano” from the details screen.
                    </Text>
                )}

                {event.courts.map((court, cIdx) => (
                    <View key={court.courtNumber} style={[styles.card, { borderColor: border }]}>
                        <Text style={[styles.cardTitle, { color: primary }]}>Court {court.courtNumber}</Text>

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
                                                placeholderTextColor={border}
                                                editable={!submitted}
                                                value={submitted ? String(m.scoreTeam1) : s.s1}
                                                onChangeText={(v) => onChangeScore(cIdx, mIdx, 1, v)}
                                            />
                                        </RNView>

                                        <View style={styles.vertDivider} />

                                        <RNView style={styles.teamCol}>
                                            <Text style={[styles.player, { color: text }]}>{m.players[2]}</Text>
                                            <Text style={[styles.player, { color: text }]}>{m.players[3]}</Text>
                                            <TextInput
                                                style={[styles.scoreInput, { borderColor: border, color: text }]}
                                                keyboardType="numeric"
                                                placeholder="0"
                                                placeholderTextColor={border}
                                                editable={!submitted}
                                                value={submitted ? String(m.scoreTeam2) : s.s2}
                                                onChangeText={(v) => onChangeScore(cIdx, mIdx, 2, v)}
                                            />
                                        </RNView>
                                    </RNView>

                                    {!submitted ? (
                                        <Pressable onPress={() => submitScore(cIdx, mIdx)} style={[styles.btn, { backgroundColor: '#2e78b7' }]}>
                                            <Text style={styles.btnText}>Submit Score</Text>
                                        </Pressable>
                                    ) : (
                                        <Text style={[styles.submitted, { color: primary }]}>✔ Score submitted</Text>
                                    )}
                                </View>
                            );
                        })}
                    </View>
                ))}

                {allScoresEntered && (
                    <Pressable onPress={proceedToPhase2} style={[styles.btn, { backgroundColor: '#222', marginTop: 16 }]}>
                        <Text style={styles.btnText}>Proceed to Phase 2</Text>
                    </Pressable>
                )}
            </ScrollView>
        </Screen>
    );
}

/** Group players by Elo into courts of 4 and create 3 Americano matches per court */
function generateCourtsByElo(players: AmericanoEvent['players']): AmericanoEvent['courts'] {
    const sorted = [...players].sort((a, b) => b.elo - a.elo);
    const courts: AmericanoEvent['courts'] = [];
    for (let i = 0; i < sorted.length; i += 4) {
        const group = sorted.slice(i, i + 4);
        if (group.length < 4) break;

        const names = group.map(p => p.name);
        const matches: Match[] = [
            { players: [names[0], names[1], names[2], names[3]], scoreTeam1: null, scoreTeam2: null },
            { players: [names[0], names[2], names[1], names[3]], scoreTeam1: null, scoreTeam2: null },
            { players: [names[0], names[3], names[1], names[2]], scoreTeam1: null, scoreTeam2: null },
        ];
        courts.push({ courtNumber: courts.length + 1, matches });
    }
    return courts;
}

const styles = StyleSheet.create({
    container: { padding: 16 },
    title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
    label: { fontSize: 16, fontWeight: '500', marginBottom: 4 },

    card: {
        marginTop: 14,
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
    },
    cardTitle: { fontSize: 18, fontWeight: '600', marginBottom: 8 },

    matchBlock: {
        marginTop: 10,
        paddingTop: 8,
        borderTopWidth: 1,
    },
    matchTitle: { fontSize: 16, fontWeight: '600', marginBottom: 6 },
    row: { flexDirection: 'row', alignItems: 'center' },
    teamCol: { flex: 1, alignItems: 'center' },
    vertDivider: { width: 1, height: '100%', backgroundColor: '#ccc', marginHorizontal: 8 },
    player: { fontSize: 14, marginVertical: 2 },
    scoreInput: {
        width: 48,
        paddingVertical: 6,
        borderWidth: 1,
        borderRadius: 6,
        textAlign: 'center',
        marginTop: 6,
    },
    btn: {
        alignSelf: 'center',
        marginTop: 10,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
    },
    btnText: { color: '#fff', fontWeight: 'bold' },
    submitted: { marginTop: 8, fontSize: 13, fontWeight: '600' },
});
