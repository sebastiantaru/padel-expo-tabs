// expo/padel-expo-tabs/src/utils/standings.ts

import { AmericanoEvent } from '@/types/americano';

export type StandingRow = {
  uid?: string;           // optional if you want to map names back
  name: string;
  mp: number;             // matches played
  gf: number;             // games for
  ga: number;             // games against
  gd: number;             // gf - ga
  pts: number;            // optional points (if you want to use)
};

export function computeStandingsFromCourts(
  courts: AmericanoEvent['courts'],
  opts?: { points?: boolean } // points = win=2, draw=1 (optional)
): Record<string, StandingRow> {
  const usePts = !!opts?.points;
  const table: Record<string, StandingRow> = {};

  const add = (name: string, forGoals: number, againstGoals: number) => {
    const row = table[name] ?? {
      name, mp: 0, gf: 0, ga: 0, gd: 0, pts: 0,
    };
    row.mp += 1;
    row.gf += forGoals;
    row.ga += againstGoals;
    row.gd = row.gf - row.ga;

    if (usePts) {
      if (forGoals > againstGoals) row.pts += 2;       // win
      else if (forGoals === againstGoals) row.pts += 1; // draw (unlikely in your format)
    }

    table[name] = row;
  };

  for (const court of courts) {
    for (const m of court.matches) {
      if (m.scoreTeam1 == null || m.scoreTeam2 == null) continue;
      const [a, b, c, d] = m.players;
      const s1 = m.scoreTeam1!;
      const s2 = m.scoreTeam2!;
      add(a, s1, s2); add(b, s1, s2);
      add(c, s2, s1); add(d, s2, s1);
    }
  }
  return table;
}

export function mergeTables(
  ...tables: Array<Record<string, StandingRow>>
): Record<string, StandingRow> {
  const out: Record<string, StandingRow> = {};
  for (const t of tables) {
    for (const [name, row] of Object.entries(t)) {
      const r = out[name] ?? { name, mp: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
      r.mp += row.mp;
      r.gf += row.gf;
      r.ga += row.ga;
      r.gd = r.gf - r.ga;
      r.pts += row.pts;
      out[name] = r;
    }
  }
  return out;
}

export function sortStandings(
  table: Record<string, StandingRow>,
  by: 'pts' | 'gf' = 'gf',
  eloByName?: Record<string, number>
): StandingRow[] {
  const rows = Object.values(table);
  rows.sort((x, y) => {
    // primary metric
    const primaryX = by === 'pts' ? x.pts : x.gf;
    const primaryY = by === 'pts' ? y.pts : y.gf;
    if (primaryX !== primaryY) return primaryY - primaryX;

    // tiebreak: GD
    if (x.gd !== y.gd) return y.gd - x.gd;

    // tiebreak: higher ELO
    if (eloByName) {
      const ex = eloByName[x.name] ?? 0;
      const ey = eloByName[y.name] ?? 0;
      if (ex !== ey) return ey - ex;
    }

    // final: name
    return x.name.localeCompare(y.name);
  });
  return rows;
}
