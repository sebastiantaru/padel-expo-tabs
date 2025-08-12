// src/ctx.tsx
import React, { useContext, createContext, type PropsWithChildren } from 'react';
import { useStorageState } from './useStorageState';

import { signInWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth';
import { createUserWithEmailAndPassword } from 'firebase/auth';

import { auth } from '@/firebaseConfig';
import { createPlayerProfile } from '@/lib/createPlayerProfile';

import { db } from '@/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';
import { Player } from '@/types/player';

const AuthContext = createContext<{
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  session?: string | null;
  isLoading: boolean;
  playerProfile?: Player | null;
  isAdmin: boolean;
}>({
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  session: null,
  isLoading: false,
  playerProfile: null,        // ✅ add this
  isAdmin: false,             // ✅ add this
});

export function useSession() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useSession must be wrapped in a <SessionProvider />');
  }
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [[isLoading, session], setSession] = useStorageState('session');
  const [playerProfile, setPlayerProfile] = React.useState<Player | null>(null);

  React.useEffect(() => {
    const loadProfile = async () => {
      if (session) {
        const docRef = doc(db, 'players', session);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          setPlayerProfile(snap.data() as Player);
        }
      } else {
        setPlayerProfile(null);
      }
    };
  
    loadProfile();
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        signIn: async (email, password) => {
          try {
            const userCred = await signInWithEmailAndPassword(auth, email, password);
            setSession(userCred.user.uid);
          } catch (err) {
            console.error('Sign-in failed', err);
          }
        },
        signUp: async (email, password, name) => {
          try {
            const userCred = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCred.user;
            // Create Firestore profile
            await createPlayerProfile({
              uid: user.uid,
              email: user.email!,
              name: name,
            });
        
            setSession(user.uid);
          } catch (err) {
            console.error('Sign-up failed', err);
          }
        },
        signOut: async () => {
          await firebaseSignOut(auth);
          setSession(null);
        },
        session,
        isLoading,
        playerProfile,
        isAdmin: playerProfile?.role === 'admin',
      }}>
      {children}
    </AuthContext.Provider>
  );
}
