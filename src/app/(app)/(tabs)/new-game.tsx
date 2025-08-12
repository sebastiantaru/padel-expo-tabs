// src\app\(app)\(tabs)\new-game.tsx
import React, { useEffect, useState } from 'react';
import { View, Alert, Pressable, Platform, ActivityIndicator } from 'react-native';
import { Text } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { generateGameName } from '@/utils/generateGameName';

const DURATIONS = [
  { label: '1 hour', value: '1h' },
  { label: '1.5 hours', value: '1.5h' },
  { label: '2 hours', value: '2h' },
];

const LEVELS = [
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
];

export default function NewGameScreen() {
  const { session, playerProfile } = useSession();
  const router = useRouter();

  const [locations, setLocations] = useState<string[]>([]);
  const [clubs, setClubs] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedClub, setSelectedClub] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [selectedDuration, setSelectedDuration] = useState<'1h' | '1.5h' | '2h'>('1h');
  const [selectedLevel, setSelectedLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (playerProfile?.preferredClubs) {
      setLocations(Object.keys(playerProfile.preferredClubs));
    }
  }, [playerProfile]);

  useEffect(() => {
    if (selectedLocation && playerProfile?.preferredClubs[selectedLocation]) {
      setClubs(playerProfile.preferredClubs[selectedLocation]);
    } else {
      setClubs([]);
    }
  }, [selectedLocation, playerProfile]);

  const handleCreateGame = async () => {
    if (!session || !selectedLocation || !selectedClub || !selectedDate || !selectedTime) {
      Alert.alert('Incomplete Form', 'Please complete all fields.');
      return;
    }

    setLoading(true);
    const start = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      selectedTime.getHours(),
      selectedTime.getMinutes()
    );
    const startTime = start.toISOString();
    const durationMin = selectedDuration === '1h' ? 60 : selectedDuration === '1.5h' ? 90 : 120;
    const endDate = new Date(start.getTime() + durationMin * 60000);

    try {
      await addDoc(collection(db, 'games'), {
        createdBy: session,
        location: selectedLocation,
        club: selectedClub,
        date: startTime.split('T')[0],
        startTime,
        endTime: endDate.toISOString(),
        players: [],
        reserves: [],
        maxPlayers: 4,
        status: 'open',
        level: selectedLevel,
        name: generateGameName(selectedLevel),
        createdAt: Timestamp.now(),
      });

      Alert.alert('Game created', undefined, [
        { text: 'OK', onPress: () => router.replace('/') },
      ]);
    } catch (error) {
      console.error('Failed to create game:', error);
      Alert.alert('Error', 'Failed to create game');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Text style={GlobalStyles.title}>Create New Game</Text>

      <Text>Location</Text>
      <Picker selectedValue={selectedLocation} onValueChange={setSelectedLocation}>
        <Picker.Item label="Select location" value="" />
        {locations.map(loc => (
          <Picker.Item key={loc} label={loc} value={loc} />
        ))}
      </Picker>

      <Text>Club</Text>
      <Picker selectedValue={selectedClub} onValueChange={setSelectedClub}>
        <Picker.Item label="Select club" value="" />
        {clubs.map(club => (
          <Picker.Item key={club} label={club} value={club} />
        ))}
      </Picker>

      <Text>Date</Text>
      <Pressable onPress={() => setShowDatePicker(true)}>
        <Text style={{ padding: 10, borderColor: '#ccc', borderWidth: 1, borderRadius: 6, marginBottom: 10 }}>
          {selectedDate.toLocaleDateString()}
        </Text>
      </Pressable>
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowDatePicker(false);
            if (date) setSelectedDate(date);
          }}
        />
      )}

      <Text>Time</Text>
      <Pressable onPress={() => setShowTimePicker(true)}>
        <Text style={{ padding: 10, borderColor: '#ccc', borderWidth: 1, borderRadius: 6, marginBottom: 10 }}>
          {selectedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </Pressable>
      {showTimePicker && (
        <DateTimePicker
          value={selectedTime}
          mode="time"
          display="default"
          onChange={(event, date) => {
            setShowTimePicker(false);
            if (date) setSelectedTime(date);
          }}
        />
      )}

      <Text>Duration</Text>
      <Picker selectedValue={selectedDuration} onValueChange={setSelectedDuration}>
        {DURATIONS.map(opt => (
          <Picker.Item key={opt.value} label={opt.label} value={opt.value} />
        ))}
      </Picker>

      <Text>Level</Text>
      <Picker selectedValue={selectedLevel} onValueChange={setSelectedLevel}>
        {LEVELS.map(opt => (
          <Picker.Item key={opt.value} label={opt.label} value={opt.value} />
        ))}
      </Picker>

      <Pressable onPress={handleCreateGame} disabled={loading}>
        <View style={{ marginTop: 20, alignItems: 'center' }}>
          {loading ? (
            <ActivityIndicator size="small" color="#2e78b7" />
          ) : (
            <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold' }}>
              Create Game
            </Text>
          )}
        </View>
      </Pressable>
    </Screen>
  );
}
