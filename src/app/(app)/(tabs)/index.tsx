import EditHomeScreenInfo from '@/components/EditHomeScreenInfo';
import { Text, View } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx'; // ✅ use path alias if configured

export default function TabOneScreen() {
  const { signOut } = useSession();

  return (
    <Screen>
      <Text style={GlobalStyles.title}>Home Tab</Text>
      <View style={GlobalStyles.separator} lightColor="#eee" darkColor="rgba(255,255,255,0.1)" />
      <EditHomeScreenInfo path="app/(tabs)/index.tsx" />

      <Text
        onPress={() => {
          signOut();
        }}
        style={{ marginTop: 20, color: 'red', textAlign: 'center' }}
      >
        Sign Out
      </Text>
    </Screen>
  );
}

