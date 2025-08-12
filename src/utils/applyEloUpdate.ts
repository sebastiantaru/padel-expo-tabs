// src/utils/applyEloUpdate.ts
import { PlayerInfo, GameScore } from '@/types/game';
import { updateElo } from './updateElo';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';

function calculateWinner(score: GameScore): 'team1' | 'team2' | null {
  let team1Sets = 0;
  let team2Sets = 0;

  for (let i = 0; i < score.team1.length; i++) {
    const t1 = score.team1[i];
    const t2 = score.team2[i];
    if (t1 > t2) team1Sets++;
    else if (t2 > t1) team2Sets++;
  }

  if (team1Sets === team2Sets) return null;
  return team1Sets > team2Sets ? 'team1' : 'team2';
}

export async function applyEloUpdate(team1: PlayerInfo[], team2: PlayerInfo[], score: GameScore) {
  const winner = calculateWinner(score);
  if (!winner) return; // tie — no update

  const allPlayers = [...team1, ...team2];

  const team1Elo = team1.reduce((sum, p) => sum + (p.elo || 1000), 0) / team1.length;
  const team2Elo = team2.reduce((sum, p) => sum + (p.elo || 1000), 0) / team2.length;

  const expected1 = 1 / (1 + Math.pow(10, (team2Elo - team1Elo) / 400));
  const expected2 = 1 - expected1;

  for (const player of allPlayers) {
    const isWinner = (winner === 'team1' && team1.includes(player)) ||
                     (winner === 'team2' && team2.includes(player));
    const actual = isWinner ? 1 : 0;
    const expected = team1.includes(player) ? expected1 : expected2;
    const newElo = await updateElo(player.elo || 1000, expected, actual);

    try {
      await updateDoc(doc(db, 'players', player.uid), { elo: newElo });
    } catch (err) {
      console.error(`Failed to update ELO for ${player.name}`, err);
    }
  }
}
