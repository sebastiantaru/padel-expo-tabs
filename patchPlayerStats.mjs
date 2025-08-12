// patchPlayerStats.mjs

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, updateDoc, doc } from 'firebase/firestore';

// Firebase configuration
const firebaseConfig = {
    apiKey: 'AIzaSyDGnqWwW2vzPu0Hun2wei8XDOCsASgbbOQ',
    authDomain: 'padel-app-15564.firebaseapp.com',
    projectId: 'padel-app-15564',
    storageBucket: 'padel-app-15564.appspot.com',
    messagingSenderId: '248598303798',
    appId: '1:248598303798:web:e9f3e7999ead64714bb497',
    measurementId: 'G-31HHBXYD5F',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Function to patch player stats
async function patchPlayerStats() {
  const snapshot = await getDocs(collection(db, 'players'));
  let count = 0;

  for (const player of snapshot.docs) {
    const data = player.data();
    const updates = {};

    if (data.gamesWon === undefined) updates.gamesWon = 0;
    if (data.gamesLost === undefined) updates.gamesLost = 0;

    if (Object.keys(updates).length > 0) {
      await updateDoc(doc(db, 'players', player.id), updates);
      console.log(`✅ Patched ${player.id}`);
      count++;
    }
  }

  console.log(`\n🎉 Finished. Patched ${count} player(s).`);
}

// Execute the function
patchPlayerStats().catch((err) => {
  console.error('❌ Failed to patch player stats:', err);
});
