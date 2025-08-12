// src\app\(app)\admin\edit-players.tsx
import Screen from '@/components/layout/Screen';
import { Text, View } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';

export default function EditPlayersScreen() {
  return (
    <Screen>
      <View style={{ padding: 16 }}>
        <Text style={GlobalStyles.title}>Edit Players</Text>
        <Text style={{ marginTop: 12 }}>This is a placeholder screen for managing players.</Text>
      </View>
    </Screen>
  );
}