// src/utils/americano.ts
import { doc, getDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { AmericanoEvent } from '@/types/americano';
import { getEloSettings } from '@/utils/eloSettings';

export type Court = AmericanoEvent['courts'][number];
export type Match = Court['matches'][number];

/**
 * Compute per-player totals FROM A GIVEN COURTS ARRAY.
 * IMPORTANT: Pass in ONLY the phase you want (e.g., event.courts of Phase N).
 * Returns: name -> { won, lost }
 */
export function computePerformanceFromCourts(courts: AmericanoEvent['courts']) {
  const perf: Record<string, { won: number; lost: number }> = {};
  for (const court of courts) {
    for (const m of court.matches) {
      if (m.scoreTeam1 == null || m.scoreTeam2 == null) continue;
      const [a, b, c, d] = m.players;
      const s1 = m.scoreTeam1!;
      const s2 = m.scoreTeam2!;

      // team 1
      for (const name of [a, b]) {
        const e = (perf[name] ||= { won: 0, lost: 0 });
        e.won += s1;
        e.lost += s2;
      }
      // team 2
      for (const name of [c, d]) {
        const e = (perf[name] ||= { won: 0, lost: 0 });
        e.won += s2;
        e.lost += s1;
      }
    }
  }
  return perf;
}

/** Sorting helper for redistribution based on (won-lost), then Elo, then name */
type PlayerPerf = { name: string; elo: number; total: number };
const cmpPlayer = (x: PlayerPerf, y: PlayerPerf) => {
  if (x.total !== y.total) return y.total - x.total; // better first
  if (x.elo !== y.elo) return y.elo - x.elo;
  return x.name.localeCompare(y.name);
};

/**
 * Rank an array of names by THIS phase only, with Elo + name tie-breakers.
 */
function rankNamesForPhase(names: string[], perfMap: Record<string, { won: number; lost: number }>, eloByName: Record<string, number>) {
  return [...names]
    .map((name) => ({
      name,
      total: (perfMap[name]?.won ?? 0) - (perfMap[name]?.lost ?? 0),
      elo: eloByName[name] ?? 0,
    }))
    .sort((a, b) => {
      if (a.total !== b.total) return b.total - a.total;
      if (a.elo !== b.elo) return b.elo - a.elo;
      return a.name.localeCompare(b.name);
    })
    .map((x) => x.name);
}

/**
 * Next-phase redistribution (PHASE-ONLY):
 * - Uses ONLY current event.courts (the phase that just ended).
 * - Court 1: send lowest down
 * - Last court: send highest up
 * - Middle courts: send lowest down AND highest up
 * - Then form Americano matches (3 combos) with top 4 by phase performance per court
 */
export function redistributeCourtsForNextPhase(event: AmericanoEvent): AmericanoEvent['courts'] {
  // Phase-only performance
  const perfMap = computePerformanceFromCourts(event.courts);
  const eloByName: Record<string, number> = {};
  event.players.forEach((p) => (eloByName[p.name] = p.elo));

  // Unique players per current court (groups)
  const groups: PlayerPerf[][] = event.courts.map((c) => {
    const set = new Set<string>();
    c.matches.forEach((m) => m.players.forEach((n) => set.add(n)));
    return Array.from(set).map((name) => ({
      name,
      elo: eloByName[name] ?? 0,
      total: (perfMap[name]?.won ?? 0) - (perfMap[name]?.lost ?? 0),
    }));
  });

  const n = groups.length;
  const next = groups.map((g) => [...g]);
  const sendDown: (PlayerPerf | null)[] = Array(n).fill(null);
  const sendUp: (PlayerPerf | null)[] = Array(n).fill(null);

  for (let i = 0; i < n; i++) {
    const sorted = [...next[i]].sort(cmpPlayer); // best→worst
    if (!sorted.length) continue;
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

  // remove sent players from their courts
  for (let i = 0; i < n; i++) {
    if (sendDown[i]) next[i] = next[i].filter((p) => p !== sendDown[i]);
    if (sendUp[i]) next[i] = next[i].filter((p) => p !== sendUp[i]);
  }
  // add to neighboring courts
  for (let i = 0; i < n; i++) {
    if (sendDown[i] && i + 1 < n) next[i + 1].push(sendDown[i]!);
    if (sendUp[i] && i - 1 >= 0) next[i - 1].push(sendUp[i]!);
  }

  // Turn each group into 3 Americano matches (top 4 by THIS phase)
  return next.map((grp, idx) => {
    const four = grp.sort(cmpPlayer).slice(0, 4).map((p) => p.name);
    if (four.length < 4) {
      // Edge case guard: if somehow a court ends with <4, return empty matches
      return { courtNumber: idx + 1, matches: [] as Match[] };
    }
    const matches: Match[] = [
      { players: [four[0], four[1], four[2], four[3]], scoreTeam1: null, scoreTeam2: null },
      { players: [four[0], four[2], four[1], four[3]], scoreTeam1: null, scoreTeam2: null },
      { players: [four[0], four[3], four[1], four[2]], scoreTeam1: null, scoreTeam2: null },
    ];
    return { courtNumber: idx + 1, matches };
  });
}

/** Initial Phase 1 courts by Elo (4 per court) */
export function generateCourtsByElo(players: AmericanoEvent['players']): AmericanoEvent['courts'] {
  const sorted = [...players].sort((a, b) => b.elo - a.elo);
  const courts: AmericanoEvent['courts'] = [];
  for (let i = 0; i < sorted.length; i += 4) {
    const g = sorted.slice(i, i + 4);
    if (g.length < 4) break;
    const names = g.map((p) => p.name);
    const matches: Match[] = [
      { players: [names[0], names[1], names[2], names[3]], scoreTeam1: null, scoreTeam2: null },
      { players: [names[0], names[2], names[1], names[3]], scoreTeam1: null, scoreTeam2: null },
      { players: [names[0], names[3], names[1], names[2]], scoreTeam1: null, scoreTeam2: null },
    ];
    courts.push({ courtNumber: courts.length + 1, matches });
  }
  return courts;
}

/** Sum totals across multiple phases’ courts */
export function sumAllCourtsTotals(allCourts: AmericanoEvent['courts'][]): Record<string, { won: number; lost: number }> {
  const agg: Record<string, { won: number; lost: number }> = {};
  for (const courts of allCourts) {
    const perf = computePerformanceFromCourts(courts);
    for (const [name, v] of Object.entries(perf)) {
      const e = (agg[name] ||= { won: 0, lost: 0 });
      e.won += v.won;
      e.lost += v.lost;
    }
  }
  return agg;
}

/**
 * Final Set builder (PHASE-ONLY):
 * Uses ONLY the performance from the current event.courts (i.e., Phase 3 just finished).
 * Produces exactly ONE fixed match per court: #1+#4 vs #2+#3 (by phase performance, Elo tiebreak).
 */
export function buildFinalSetCourts(event: AmericanoEvent): AmericanoEvent['courts'] {
  const perfMap = computePerformanceFromCourts(event.courts);
  const eloByName: Record<string, number> = {};
  event.players.forEach((p) => (eloByName[p.name] = p.elo));

  const courts: AmericanoEvent['courts'] = event.courts.map((c, idx) => {
    // unique names that were on this court in the phase
    const set = new Set<string>();
    c.matches.forEach((m) => m.players.forEach((n) => set.add(n)));
    const four = Array.from(set);

    const rankedNames = rankNamesForPhase(four, perfMap, eloByName); // length could be <4 if data odd
    if (rankedNames.length < 4) {
      return { courtNumber: idx + 1, matches: [] as Match[] };
    }

    const match: Match = {
      players: [rankedNames[0], rankedNames[3], rankedNames[1], rankedNames[2]],
      scoreTeam1: null,
      scoreTeam2: null,
    };

    return { courtNumber: idx + 1, matches: [match] };
  });

  return courts;
}

/**
 * Finalize event:
 * - Aggregates ONLY snapshots: _phase1Courts + _phase2Courts + _phase3Courts + _finalCourts
 * - Computes new Elo from merged results
 * - Marks event finished and stores _finalStandings snapshot
 */
export async function finalizeAmericanoEvent(eventId: string) {
  // 1) Load event
  const ref = doc(db, 'americanoEvents', eventId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Event not found');
  const ev = { id: snap.id, ...(snap.data() as Omit<AmericanoEvent, 'id'>) } as AmericanoEvent;

  // 2) Gather courts ONLY from snapshots; if a snapshot is missing, treat as empty.
  const phase1 = (ev as any)._phase1Courts ?? [];
  const phase2 = (ev as any)._phase2Courts ?? [];
  const phase3 = (ev as any)._phase3Courts ?? [];
  const finalSet = (ev as any)._finalCourts ?? [];

  const totals = sumAllCourtsTotals([phase1, phase2, phase3, finalSet]); // name -> {won,lost}

  // Avoid division-by-zero if no scores were recorded
  const names = Object.keys(totals);
  const nets = names.length ? names.map((n) => totals[n].won - totals[n].lost) : [0];
  const minNet = Math.min(...nets, 0);
  const maxNet = Math.max(...nets, 0);
  const denom = Math.max(1, maxNet - minNet);

  // Average field Elo
  const avgElo =
    ev.players.reduce((s, p) => s + (p.elo || 1000), 0) / Math.max(1, ev.players.length);

  // 3) Elo settings
  let kFactor = 32,
    minElo = 400,
    maxElo = 2400;
  try {
    const s = await getEloSettings();
    kFactor = s.kFactor;
    minElo = s.minElo;
    maxElo = s.maxElo;
  } catch (e) {
    console.error('READ eloSettings failed', e);
  }

  // 4) Batch update /players Elo
  const batch = writeBatch(db);
  const standings: Array<{
    name: string;
    won: number;
    lost: number;
    net: number;
    oldElo: number;
    newElo: number;
    uid: string;
  }> = [];

  for (const p of ev.players) {
    const name = p.name;
    const currentElo = p.elo || 1000;
    const won = totals[name]?.won ?? 0;
    const lost = totals[name]?.lost ?? 0;
    const net = won - lost;

    const actual = (net - minNet) / denom; // [0..1] based on field scaling
    const expected = 1 / (1 + Math.pow(10, (avgElo - currentElo) / 400));
    const raw = currentElo + kFactor * (actual - expected);
    const newElo = Math.max(minElo, Math.min(maxElo, Math.round(raw)));

    standings.push({ name, won, lost, net, oldElo: currentElo, newElo, uid: p.uid });
    batch.update(doc(db, 'players', p.uid), { elo: newElo });
  }

  try {
    await batch.commit();
  } catch (e) {
    console.error('UPDATE players batch failed', e);
    throw e;
  }

  // 5) Mark event finished and store final standings snapshot
  try {
    await updateDoc(ref, {
      finished: true,
      phaseStatus: 'completed',
      _finalStandings: standings,
    });
  } catch (e) {
    console.error('UPDATE event failed', e);
    throw e;
  }
}
