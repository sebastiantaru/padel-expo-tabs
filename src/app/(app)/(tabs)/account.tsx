// src\app\(app)\(tabs)\account.tsx
import React from 'react';
import Screen from '@/components/layout/Screen';
import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';
import { Link } from 'expo-router';

export default function AccountScreen() {
  const { signOut } = useSession();
  const { playerProfile } = useSession();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Sign-out failed', err);
    }
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Text style={GlobalStyles.title}>{playerProfile?.name || 'Account'}</Text>
        {playerProfile?.elo !== undefined && (
          <Text style={{ fontSize: 18 }}>ELO: {playerProfile.elo}</Text>
        )}
      </View>

      <View style={GlobalStyles.separator} lightColor="#eee" darkColor="rgba(255,255,255,0.1)" />
      {/* <EditScreenInfo path="app/(tabs)/account.tsx" /> */}

      <Link href="/edit-profile">
        <Text style={{ color: '#2e78b7', textAlign: 'center', marginTop: 20 }}>
          Edit Profile
        </Text>
      </Link>

      <Link href="/preferred-clubs">
        <Text style={{ color: '#2e78b7', textAlign: 'center', marginTop: 15 }}>
          Preferred Clubs
        </Text>
      </Link>

      <Link href="/games-history">
        <Text style={{ color: '#2e78b7', textAlign: 'center', marginTop: 15 }}>
          My Game History
        </Text>
      </Link>

      <Text
        onPress={handleSignOut}
        style={{ color: 'red', textAlign: 'center', marginTop: 30, fontWeight: 'bold' }}
      >
        Sign Out
      </Text>
    </Screen>
  );

}
