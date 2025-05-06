import React, { useEffect, useState } from 'react';
import { View, Alert } from 'react-native';
import { Text } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';
import { collection, getDocs, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';

export default function NewGameScreen() {
  const { session, playerProfile } = useSession();
  const router = useRouter();

  const [locations, setLocations] = useState<string[]>([]);
  const [clubs, setClubs] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedClub, setSelectedClub] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<'1h' | '1.5h' | '2h'>('1h');

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (playerProfile?.preferredClubs) {
      const locs = Object.keys(playerProfile.preferredClubs);
      setLocations(locs);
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
    setError(null);
    if (!session || !selectedLocation || !selectedClub || !selectedDate || !selectedTime) {
      setError('Please complete all fields.');
      return;
    }

    const start = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      selectedTime.getHours(),
      selectedTime.getMinutes()
    );
    const startTime = start.toISOString();
    const durationMs = selectedDuration === '1h' ? 60 : selectedDuration === '1.5h' ? 90 : 120;
    const endDate = new Date(start.getTime() + durationMs * 60000);

    try {
      await addDoc(collection(db, 'games'), {
        createdBy: session,
        location: selectedLocation,
        club: selectedClub,
        date: startTime.split('T')[0],
        startTime: startTime,
        endTime: endDate.toISOString(),
        players: [],
        reserves: [],
        maxPlayers: 4,
        status: 'open',
        createdAt: Timestamp.now(),
      });
      Alert.alert('Game created', undefined, [
        {
          text: 'OK',
          onPress: () => router.replace('/'),
        },
      ]);
    } catch (error) {
      console.error('Failed to create game:', error);
      Alert.alert('Failed to create game');
    }
  };

  return (
    <Screen>
      <Text style={GlobalStyles.title}>Create New Game</Text>

      {error && <Text style={{ color: 'red', marginVertical: 10 }}>{error}</Text>}

      <Text>Location</Text>
      <Picker
        selectedValue={selectedLocation}
        onValueChange={(itemValue) => setSelectedLocation(itemValue)}>
        <Picker.Item label="Select location" value="" />
        {locations.map(loc => (
          <Picker.Item key={loc} label={loc} value={loc} />
        ))}
      </Picker>

      <Text>Club</Text>
      <Picker
        selectedValue={selectedClub}
        onValueChange={(itemValue) => setSelectedClub(itemValue)}>
        <Picker.Item label="Select club" value="" />
        {clubs.map(club => (
          <Picker.Item key={club} label={club} value={club} />
        ))}
      </Picker>

      <Text>Date</Text>
      <Pressable onPress={() => setShowDatePicker(true)}>
        <Text style={{
          padding: 10,
          borderColor: '#ccc',
          borderWidth: 1,
          borderRadius: 6,
          marginBottom: 10,
        }}>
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
        <Text style={{
          padding: 10,
          borderColor: '#ccc',
          borderWidth: 1,
          borderRadius: 6,
          marginBottom: 10,
        }}>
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
      <Picker
        selectedValue={selectedDuration}
        onValueChange={(itemValue) => setSelectedDuration(itemValue)}>
        <Picker.Item label="1 hour" value="1h" />
        <Picker.Item label="1.5 hours" value="1.5h" />
        <Picker.Item label="2 hours" value="2h" />
      </Picker>

      <Pressable onPress={handleCreateGame}>
        <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold', textAlign: 'center', marginTop: 20 }}>
          Create Game
        </Text>
      </Pressable>
    </Screen>
  );
}
