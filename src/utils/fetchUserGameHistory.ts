// src\utils\fetchUserGameHistory.ts
import { db } from '@/firebaseConfig';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Game } from '@/types/game';

export async function fetchUserGameHistory(uid: string): Promise<Game[]> {
  const gamesRef = collection(db, 'games');
  const snapshot = await getDocs(gamesRef);

  const userGames: Game[] = [];

  snapshot.forEach(doc => {
    const data = doc.data() as Game;
    const played = data.players.some(p => p.uid === uid);
    const finished = !!data.score;
    if (played && finished) {
      userGames.push({ ...data, id: doc.id });
    }
  });

  return userGames.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
}
