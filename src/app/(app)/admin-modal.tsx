// src\app\(app)\admin-modal.tsx
import { Text, View, ScrollView } from '@/components/Themed';
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';

export default function AdminModal() {
  const router = useRouter();
  const { isAdmin } = useSession();

  if (!isAdmin) {
    return (
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 16, color: 'red' }}>Access Denied</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[GlobalStyles.title, { fontSize: 24, textAlign: 'center', marginBottom: 16 }]}>
          Admin Tools
        </Text>

        <View style={{ gap: 12 }}>
          <Pressable onPress={() => router.push({ pathname: '/(app)/admin/create-americano' })}>
            <Text style={{ fontSize: 16 }}>➕ Create Americano</Text>
          </Pressable>

          <Pressable onPress={() => router.push({ pathname: '/(app)/admin/edit-players' })}>
            <Text style={{ fontSize: 16 }}>👥 Edit Players</Text>
          </Pressable>

          <Pressable onPress={() => router.push({ pathname: '/(app)/admin/edit-locations' })}>
            <Text style={{ fontSize: 16 }}>📍 Edit Clubs & Locations</Text>
          </Pressable>

          <Pressable onPress={() => router.push({ pathname: '/(app)/admin/fix-games' })}>
            <Text style={{ fontSize: 16 }}>🛠️ Patch Games Missing maxPlayers</Text>
          </Pressable>

          {/* <Pressable onPress={() => router.push({ pathname: '/(app)/admin/patch-player-stats' })}>
  <Text style={{ fontSize: 16 }}>🛠️ Fix Player Stats</Text>
</Pressable> */}

        </View>
      </ScrollView>
    </Screen>
  );
}
