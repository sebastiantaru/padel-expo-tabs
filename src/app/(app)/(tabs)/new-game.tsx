// src\app\(app)\(tabs)\new-game.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Platform } from 'react-native';
import { Text, View as TView } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { generateGameName } from '@/utils/generateGameName';
import { useTheme } from '@react-navigation/native';
import Button from '@/components/ui/Button';

const DURATIONS = [
  { label: '1 hour', value: '1h' as const },
  { label: '1.5 hours', value: '1.5h' as const },
  { label: '2 hours', value: '2h' as const },
];
type DurationVal = typeof DURATIONS[number]['value'];

const LEVELS = [
  { label: 'Beginner', value: 'beginner' as const },
  { label: 'Intermediate', value: 'intermediate' as const },
  { label: 'Advanced', value: 'advanced' as const },
];
type LevelVal = typeof LEVELS[number]['value'];

export default function NewGameScreen() {
  const { session, playerProfile } = useSession();
  const router = useRouter();
  const { colors } = useTheme();

  const [locations, setLocations] = useState<string[]>([]);
  const [clubs, setClubs] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedClub, setSelectedClub] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [selectedDuration, setSelectedDuration] = useState<DurationVal>('1h');
  const [selectedLevel, setSelectedLevel] = useState<LevelVal>('intermediate');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  // Prefill locations from preferred clubs
  useEffect(() => {
    if (playerProfile?.preferredClubs) {
      const locs = Object.keys(playerProfile.preferredClubs);
      setLocations(locs);
      // preselect first location if none selected
      if (!selectedLocation && locs.length > 0) setSelectedLocation(locs[0]);
    }
  }, [playerProfile]);

  // Update clubs when location changes
  useEffect(() => {
    if (selectedLocation && playerProfile?.preferredClubs[selectedLocation]) {
      const list = playerProfile.preferredClubs[selectedLocation];
      setClubs(list);
      // preselect first club if none selected
      if (!selectedClub && list.length > 0) setSelectedClub(list[0]);
    } else {
      setClubs([]);
      setSelectedClub('');
    }
  }, [selectedLocation, playerProfile]);

  // Form validity
  const isFormValid = useMemo(() => {
    return Boolean(
      session &&
      selectedLocation &&
      selectedClub &&
      selectedDate &&
      selectedTime
    );
  }, [session, selectedLocation, selectedClub, selectedDate, selectedTime]);

  const handleCreateGame = async () => {
    if (!isFormValid) {
      Alert.alert('Incomplete Form', 'Please complete all fields.');
      return;
    }

    try {
      setLoading(true);

      // Build local start Date from selected date + selected time
      const start = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        selectedTime.getHours(),
        selectedTime.getMinutes()
      );
      const startISO = start.toISOString();
      const durationMin = selectedDuration === '1h' ? 60 : selectedDuration === '1.5h' ? 90 : 120;
      const end = new Date(start.getTime() + durationMin * 60000);

      await addDoc(collection(db, 'games'), {
        createdBy: session, // expects a uid (string)
        location: selectedLocation,
        club: selectedClub,
        date: startISO.split('T')[0], // keep if other screens rely on it
        startTime: startISO,
        endTime: end.toISOString(),
        players: [],
        reserves: [],
        maxPlayers: 4,
        status: 'open',
        level: selectedLevel,
        name: generateGameName(selectedLevel),
        createdAt: Timestamp.now(),
      });

      Alert.alert('Game created', undefined, [{ text: 'OK', onPress: () => router.replace('/') }]);
    } catch (error) {
      console.error('Failed to create game:', error);
      Alert.alert('Error', 'Failed to create game');
    } finally {
      setLoading(false);
    }
  };

  // Reusable themed styles
  const labelStyle = { color: colors.text, marginTop: 16, marginBottom: 8 };
  const inputStyle = {
    padding: 12,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    backgroundColor: colors.card,
  } as const;
  const sectionCard = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
  } as const;

  return (
    <Screen>
      <Text style={GlobalStyles.title}>Create New Game</Text>

      {/* Location */}
      <Text style={labelStyle}>Location</Text>
      <TView style={sectionCard}>
        <Picker
          selectedValue={selectedLocation}
          onValueChange={(v) => setSelectedLocation(v)}
          dropdownIconColor={colors.text}
          mode={Platform.OS === 'android' ? 'dropdown' : 'dialog'}
          style={{ color: colors.text }}
          itemStyle={{ color: colors.text }}
        >
          {locations.length === 0 && <Picker.Item label="No locations" value="" color={colors.text} />}
          {locations.map((loc) => (
            <Picker.Item key={loc} label={loc} value={loc} color={colors.text} />
          ))}
        </Picker>
      </TView>

      {/* Club */}
      <Text style={labelStyle}>Club</Text>
      <TView style={sectionCard}>
        <Picker
          selectedValue={selectedClub}
          onValueChange={(v) => setSelectedClub(v)}
          dropdownIconColor={colors.text}
          mode={Platform.OS === 'android' ? 'dropdown' : 'dialog'}
          style={{ color: colors.text }}
          itemStyle={{ color: colors.text }}
        >
          {clubs.length === 0 && <Picker.Item label="No clubs" value="" color={colors.text} />}
          {clubs.map((club) => (
            <Picker.Item key={club} label={club} value={club} color={colors.text} />
          ))}
        </Picker>
      </TView>

      {/* Date */}
      <Text style={labelStyle}>Date</Text>
      <Pressable onPress={() => setShowDatePicker(true)} accessibilityRole="button">
        <TView style={inputStyle}>
          <Text>{selectedDate.toLocaleDateString()}</Text>
        </TView>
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
          minimumDate={new Date()} // 👈 prevent past dates
        />
      )}

      {/* Time */}
      <Text style={labelStyle}>Time</Text>
      <Pressable onPress={() => setShowTimePicker(true)} accessibilityRole="button">
        <TView style={inputStyle}>
          <Text>{selectedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </TView>
      </Pressable>
      {showTimePicker && (
        <DateTimePicker
          value={selectedTime}
          mode="time"
          display="default"
          is24Hour // 👈 cleaner on Android (optional)
          onChange={(event, date) => {
            setShowTimePicker(false);
            if (date) setSelectedTime(date);
          }}
        />
      )}

      {/* Duration */}
      <Text style={labelStyle}>Duration</Text>
      <TView style={sectionCard}>
        <Picker
          selectedValue={selectedDuration}
          onValueChange={(v) => setSelectedDuration(v as DurationVal)}
          dropdownIconColor={colors.text}
          mode={Platform.OS === 'android' ? 'dropdown' : 'dialog'}
          style={{ color: colors.text }}
          itemStyle={{ color: colors.text }}
        >
          {DURATIONS.map((opt) => (
            <Picker.Item key={opt.value} label={opt.label} value={opt.value} color={colors.text} />
          ))}
        </Picker>
      </TView>

      {/* Level */}
      <Text style={labelStyle}>Level</Text>
      <TView style={sectionCard}>
        <Picker
          selectedValue={selectedLevel}
          onValueChange={(v) => setSelectedLevel(v as LevelVal)}
          dropdownIconColor={colors.text}
          mode={Platform.OS === 'android' ? 'dropdown' : 'dialog'}
          style={{ color: colors.text }}
          itemStyle={{ color: colors.text }}
        >
          {LEVELS.map((opt) => (
            <Picker.Item key={opt.value} label={opt.label} value={opt.value} color={colors.text} />
          ))}
        </Picker>
      </TView>

      {/* Submit */}
      <Button
        title="Create Game"
        onPress={handleCreateGame}
        loading={loading}
        disabled={!isFormValid}
        fullWidth
        style={{ marginTop: 20 }}
      />
    </Screen>
  );
}
