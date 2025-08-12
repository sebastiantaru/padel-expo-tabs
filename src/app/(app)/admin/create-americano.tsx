// src/app/(app)/admin/create-americano.tsx
import Screen from '@/components/layout/Screen';
import { Text, View, ScrollView } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Pressable, Alert } from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSession } from '@/ctx';
import { Timestamp, addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Club } from '@/types/club';

export default function CreateAmericanoScreen() {
  const { session } = useSession();
  const router = useRouter();

  const [locations, setLocations] = useState<string[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedClub, setSelectedClub] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [maxPlayers, setMaxPlayers] = useState(16);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    const fetchLocations = async () => {
      const snapshot = await getDocs(collection(db, 'clubs'));
      const allClubs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Club[];
      const uniqueLocations = Array.from(new Set(allClubs.map(c => c.location)));
      setLocations(uniqueLocations);
    };

    fetchLocations();
  }, []);

  useEffect(() => {
    const fetchClubsForLocation = async () => {
      if (!selectedLocation) return;
      const snapshot = await getDocs(query(collection(db, 'clubs'), where('location', '==', selectedLocation)));
      const locationClubs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Club[];
      setClubs(locationClubs);
    };

    fetchClubsForLocation();
  }, [selectedLocation]);

  const handleCreate = async () => {
    console.log('SESSION VALUE:', session);

    if (!session || !selectedLocation || !selectedClub || !date || !time) {
      Alert.alert('Please complete all fields');
      return;
    }

    const start = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes()
    );

    try {
      await addDoc(collection(db, 'americanoEvents'), {
        createdBy: session,
        location: selectedLocation,
        club: selectedClub,
        date: start.toISOString().split('T')[0],
        startTime: start.toISOString(),
        players: [],
        reserves: [],
        maxPlayers,
        courts: [],
        phase: 1,
        phaseStatus: 'not_started',
        started: false,
        finished: false,
        createdAt: Timestamp.now(),
      });

      Alert.alert('Americano event created');
      router.replace('/');
    } catch (err) {
      console.error('Error creating event:', err);
      Alert.alert('Failed to create event');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[GlobalStyles.title, { fontSize: 24, textAlign: 'center', marginBottom: 16 }]}>Create Americano</Text>

        <Text>Location</Text>
        <Picker
          selectedValue={selectedLocation}
          onValueChange={val => {
            setSelectedLocation(val);
            setSelectedClub('');
          }}
        >
          <Picker.Item label="Select location" value="" />
          {locations.map(loc => (
            <Picker.Item key={loc} label={loc} value={loc} />
          ))}
        </Picker>

        <Text>Club</Text>
        <Picker
          selectedValue={selectedClub}
          onValueChange={val => setSelectedClub(val)}
          enabled={!!selectedLocation}
        >
          <Picker.Item label="Select club" value="" />
          {clubs.map(club => (
            <Picker.Item key={club.id} label={club.name} value={club.name} />
          ))}
        </Picker>

        <Text>Date</Text>
        <Pressable onPress={() => setShowDatePicker(true)}>
          <Text style={{ padding: 10, borderColor: '#ccc', borderWidth: 1, borderRadius: 6, marginBottom: 10 }}>
            {date.toLocaleDateString()}
          </Text>
        </Pressable>
        {showDatePicker && (
          <DateTimePicker
            value={date}
            mode="date"
            display="default"
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) setDate(selectedDate);
            }}
          />
        )}

        <Text>Start Time</Text>
        <Pressable onPress={() => setShowTimePicker(true)}>
          <Text style={{ padding: 10, borderColor: '#ccc', borderWidth: 1, borderRadius: 6, marginBottom: 10 }}>
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </Pressable>
        {showTimePicker && (
          <DateTimePicker
            value={time}
            mode="time"
            display="default"
            onChange={(event, selectedTime) => {
              setShowTimePicker(false);
              if (selectedTime) setTime(selectedTime);
            }}
          />
        )}

        <Text>Max Players</Text>
        <Picker
          selectedValue={maxPlayers}
          onValueChange={(val) => setMaxPlayers(val)}
        >
          {[8, 12, 16, 20].map(num => (
            <Picker.Item key={num} label={`${num}`} value={num} />
          ))}
        </Picker>

        <Pressable onPress={handleCreate}>
          <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold', textAlign: 'center', marginTop: 20 }}>
            Create Event
          </Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
