// src/firebaseConfig.ts
/* import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyDGnqWwW2vzPu0Hun2wei8XDOCsASgbbOQ",
    authDomain: "padel-app-15564.firebaseapp.com",
    projectId: "padel-app-15564",
    storageBucket: "padel-app-15564.firebasestorage.app",
    messagingSenderId: "248598303798",
    appId: "1:248598303798:web:e9f3e7999ead64714bb497",
    measurementId: "G-31HHBXYD5F"
  };

  const app = initializeApp(firebaseConfig);

  const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
  
  const db = getFirestore(app);

  export { auth, db }; */

  import { initializeApp } from 'firebase/app';
  import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
  import AsyncStorage from '@react-native-async-storage/async-storage';
  import { getFirestore } from 'firebase/firestore';
  import { Platform } from 'react-native';
  
  const firebaseConfig = {
    apiKey: 'AIzaSyDGnqWwW2vzPu0Hun2wei8XDOCsASgbbOQ',
    authDomain: 'padel-app-15564.firebaseapp.com',
    projectId: 'padel-app-15564',
    storageBucket: 'padel-app-15564.firebasestorage.app',
    messagingSenderId: '248598303798',
    appId: '1:248598303798:web:e9f3e7999ead64714bb497',
    measurementId: 'G-31HHBXYD5F',
  };
  
  const app = initializeApp(firebaseConfig);
  
  // ✅ Only use getReactNativePersistence on native platforms
  const auth = Platform.OS === 'web'
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
  
  const db = getFirestore(app);
  
  export { auth, db };
  