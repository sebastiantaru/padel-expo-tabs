import Screen from '@/components/layout/Screen';

import EditScreenInfo from '@/components/EditScreenInfo';
import { Text, View } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';

import { useSession } from '@/ctx';

export default function AccountScreen() {
  const { signOut } = useSession();

  return (
    <Screen>
      <Text style={GlobalStyles.title}>Account</Text>
      <View style={GlobalStyles.separator} lightColor="#eee" darkColor="rgba(255,255,255,0.1)" />
      <EditScreenInfo path="app/(tabs)/account.tsx" />

      <Text
        onPress={signOut}
        style={{ color: 'red', textAlign: 'center', marginTop: 30, fontWeight: 'bold' }}
      >
        Sign Out
      </Text>
    </Screen>
  );
}
