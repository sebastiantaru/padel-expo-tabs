// src\app\(app)\admin\edit-locations.tsx
import Screen from '@/components/layout/Screen';
import { Text, View } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';

export default function EditLocationsScreen() {
  return (
    <Screen>
      <View style={{ padding: 16 }}>
        <Text style={GlobalStyles.title}>Edit Clubs & Locations</Text>
        <Text style={{ marginTop: 12 }}>This is a placeholder screen for editing club and location data.</Text>
      </View>
    </Screen>
  );
}