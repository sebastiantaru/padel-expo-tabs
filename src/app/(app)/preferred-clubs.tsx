import React, { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { View, Text, ScrollView } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { Checkbox } from 'react-native-paper';
import { useSession } from '@/ctx';
import { Alert, Pressable } from 'react-native';
import { Club } from '@/types/club';
import { useRouter } from 'expo-router';

export default function PreferredClubsScreen() {
  const { session, playerProfile } = useSession();
  const [clubsByLocation, setClubsByLocation] = useState<Record<string, string[]>>({});
  const [selectedClubs, setSelectedClubs] = useState<Record<string, string[]>>({});
  const router = useRouter();

  useEffect(() => {
    const fetchClubs = async () => {
      const snapshot = await getDocs(collection(db, 'clubs'));
      const grouped: Record<string, string[]> = {};

      snapshot.forEach(doc => {
        const data = doc.data() as Club;
        if (!grouped[data.location]) grouped[data.location] = [];
        grouped[data.location].push(data.name);
      });

      setClubsByLocation(grouped);

      if (playerProfile?.preferredClubs) {
        setSelectedClubs(playerProfile.preferredClubs);
      }
    };

    fetchClubs();
  }, [playerProfile]);

  const toggleClub = (location: string, club: string) => {
    setSelectedClubs(prev => {
      const current = prev[location] || [];
      const updated = current.includes(club)
        ? current.filter(c => c !== club)
        : [...current, club];
      return { ...prev, [location]: updated };
    });
  };

  const handleSave = async () => {
    if (!session) return;

    try {
      await updateDoc(doc(db, 'players', session), {
        preferredClubs: selectedClubs,
      });
      Alert.alert('Preferences saved', undefined, [
        {
          text: 'OK',
          onPress: () => router.replace('/(app)/(tabs)/account'),
        },
      ]);
    } catch (err) {
      console.error('Failed to update preferred clubs', err);
      Alert.alert('Failed to save preferences');
    }
  };

  return (
    <Screen>
      <ScrollView style={{ padding: 20 }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 20 }}>Preferred Clubs</Text>

        {Object.entries(clubsByLocation)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([location, clubs]) => (
            <View key={location} style={{ marginBottom: 20 }}>
              <Text style={{ fontSize: 18, marginBottom: 10 }}>{location}</Text>
              {clubs.map(club => (
                <Pressable
                  key={club}
                  onPress={() => toggleClub(location, club)}
                  style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}
                >
                  <Checkbox
                    status={selectedClubs[location]?.includes(club) ? 'checked' : 'unchecked'}
                  />
                  <Text>{club}</Text>
                </Pressable>
              ))}
            </View>
          ))}

        <Pressable onPress={handleSave}>
          <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold', textAlign: 'center' }}>
            Save Preferences
          </Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
