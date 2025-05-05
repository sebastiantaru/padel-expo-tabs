import { initializeApp } from 'firebase/app';
// import { initializeAuth, getReactNativePersistence } from 'firebase/auth/react-native';
// import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAuth } from 'firebase/auth'; // ✅ Use default auth method

import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDGnqWwW2vzPu0Hun2wei8XDOCsASgbbOQ',
  authDomain: 'padel-app-15564.firebaseapp.com',
  projectId: 'padel-app-15564',
  storageBucket: 'padel-app-15564.appspot.com',
  messagingSenderId: '248598303798',
  appId: '1:248598303798:web:e9f3e7999ead64714bb497',
  measurementId: 'G-31HHBXYD5F'
};

const app = initializeApp(firebaseConfig);

// export const auth = initializeAuth(app, {
//   persistence: getReactNativePersistence(AsyncStorage),
// });
// export const auth = getAuth(app); // ✅ Works with Expo


// export const db = getFirestore(app);
