// src/app/(app)/(tabs)/index.tsx
import React, { useState, useCallback } from 'react';
import { View, Text } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';
import HomeEventList from '@/components/HomeEventList';

export default function HomeScreen() {
  const { signOut } = useSession();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
  }, []);

  return (
    <Screen noScroll>
      <HomeEventList
        refreshing={refreshing}
        onRefreshed={() => setRefreshing(false)}
        ListHeaderComponent={
          <View>
            <Text style={[GlobalStyles.title, { fontSize: 24, textAlign: 'center', marginVertical: 16 }]}>
              Upcoming Padel Events
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={{ marginTop: 32, alignItems: 'center' }}>
            <Text onPress={signOut} style={{ color: 'red', fontWeight: 'bold', paddingVertical: 12 }}>
              Sign Out
            </Text>
          </View>
        }
      />
    </Screen>

  );
}
