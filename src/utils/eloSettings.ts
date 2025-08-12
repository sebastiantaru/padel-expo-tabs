// src/utils/eloSettings.ts
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';

export type EloSettings = {
  kFactor: number;
  minElo: number;
  maxElo: number;
};

export async function getEloSettings(): Promise<EloSettings> {
  const ref = doc(db, 'config', 'eloSettings');
  const snap = await getDoc(ref);
  const data = snap.exists() ? snap.data()! : {};
  return {
    kFactor: data.kFactor ?? 32,
    minElo: data.minElo ?? 400,
    maxElo: data.maxElo ?? 2400,
  };
}
