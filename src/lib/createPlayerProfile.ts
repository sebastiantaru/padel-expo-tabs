import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Player } from '@/types/player';

export async function createPlayerProfile(user: {
  uid: string;
  email: string;
  name?: string | null;
}) {
  const player: Player = {
    uid: user.uid,
    email: user.email,
    name: user.name || '',
    phone: '',
    gender: '',
    hand: '',
    tshirtSize: '',
    elo: 500, // default starting Elo
    credits: 0,
    profileCompleted: false,
    createdAt: serverTimestamp() as any,
    photoURL: null,
    preferredClubs: {},
    role: 'player',
  };

  await setDoc(doc(db, 'players', user.uid), player);
}
