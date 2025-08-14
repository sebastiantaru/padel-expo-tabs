// src/app/(app)/admin/create-americano.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Alert } from 'react-native';
import { Text, View as TView, ScrollView as TScrollView } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useRouter } from 'expo-router';
import { useSession } from '@/ctx';
import { Timestamp, addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/firebaseConfig';
import { Club } from '@/types/club';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useTheme } from '@react-navigation/native';
import { useAppTheme } from '@/ctx/ThemeContext';
import Button from '@/components/ui/Button';

export default function CreateAmericanoScreen() {
  const { session, isAdmin } = useSession();
  const router = useRouter();
  const { colors } = useTheme();
  const { resolved } = useAppTheme();

  const [locations, setLocations] = useState<string[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedClub, setSelectedClub] = useState('');

  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());

  const [maxPlayers, setMaxPlayers] = useState<number>(16);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // ─────────────────────────────────────────────
  // Data
  // ─────────────────────────────────────────────
  useEffect(() => {
    const fetchLocations = async () => {
      const snapshot = await getDocs(collection(db, 'clubs'));
      const allClubs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Club[];
      const uniqueLocations = Array.from(new Set(allClubs.map((c) => c.location)));
      setLocations(uniqueLocations);
    };
    fetchLocations();
  }, []);

  useEffect(() => {
    const fetchClubsForLocation = async () => {
      if (!selectedLocation) {
        setClubs([]);
        return;
      }
      const snapshot = await getDocs(
        query(collection(db, 'clubs'), where('location', '==', selectedLocation))
      );
      const locationClubs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Club[];
      setClubs(locationClubs);
    };
    fetchClubsForLocation();
  }, [selectedLocation]);

  // ─────────────────────────────────────────────
  // Web-friendly date/time fallback
  // ─────────────────────────────────────────────
  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return [y, y + 1];
  }, []);
  const months = Array.from({ length: 12 }, (_, i) => i);
  const daysInMonth = useMemo(() => {
    const d = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    return Array.from({ length: d }, (_, i) => i + 1);
  }, [date.getFullYear(), date.getMonth()]);
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minuteSteps = [0, 15, 30, 45];

  const webSetDatePart = (part: 'year' | 'month' | 'day', v: number) => {
    const y = part === 'year' ? v : date.getFullYear();
    const m = part === 'month' ? v : date.getMonth();
    const d = part === 'day' ? v : date.getDate();
    const safeDay = Math.min(d, new Date(y, m + 1, 0).getDate());
    setDate(new Date(y, m, safeDay, date.getHours(), date.getMinutes()));
  };
  const webSetTimePart = (part: 'hour' | 'minute', v: number) => {
    const h = part === 'hour' ? v : time.getHours();
    const min = part === 'minute' ? v : time.getMinutes();
    setTime(new Date(time.getFullYear(), time.getMonth(), time.getDate(), h, min));
  };

  // ─────────────────────────────────────────────
  // Create
  // ─────────────────────────────────────────────
  const handleCreate = async () => {
    if (!isAdmin) {
      Alert.alert('Permission denied', 'Only admins can create Americano events.');
      return;
    }

    if (!session || !selectedLocation || !selectedClub || !date || !time) {
      Alert.alert('Incomplete Form', 'Please complete all fields.');
      return;
    }

    if (maxPlayers % 4 !== 0) {
      Alert.alert('Invalid max players', 'Max players must be a multiple of 4.');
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

  // ─────────────────────────────────────────────
  // Themed helpers
  // ─────────────────────────────────────────────
  const label = { color: colors.text, marginTop: 14, marginBottom: 6 };
  const sectionCard = {
    backgroundColor: resolved === 'dark' ? '#1e1e1e' : colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  } as const;
  const pickerText = { color: colors.text } as const;

  if (!isAdmin) {
    return (
      <Screen>
        <TScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={[GlobalStyles.title, { textAlign: 'center' }]}>Create Americano</Text>
          <Text style={{ marginTop: 12 }}>
            You don't have permission to create Americano events.
          </Text>
          <Button title="← Back" onPress={() => router.back()} variant="ghost" style={{ marginTop: 12 }} />
        </TScrollView>
      </Screen>
    );
  }

  return (
    <Screen>
      <TScrollView contentContainerStyle={{ padding: 16 }}>
        <Text style={[GlobalStyles.title, { fontSize: 24, textAlign: 'center', marginBottom: 16 }]}>
          Create Americano
        </Text>

        {/* Location */}
        <Text style={label}>Location</Text>
        <TView style={sectionCard}>
          <Picker
            selectedValue={selectedLocation}
            onValueChange={(val) => {
              setSelectedLocation(val);
              setSelectedClub('');
            }}
            dropdownIconColor={colors.text}
            style={pickerText}
            itemStyle={{ color: colors.text }}
          >
            <Picker.Item label="Select location" value="" color={colors.text} />
            {locations.map((loc) => (
              <Picker.Item key={loc} label={loc} value={loc} color={colors.text} />
            ))}
          </Picker>
        </TView>

        {/* Club */}
        <Text style={label}>Club</Text>
        <TView style={sectionCard}>
          <Picker
            selectedValue={selectedClub}
            onValueChange={(val) => setSelectedClub(val)}
            enabled={!!selectedLocation}
            dropdownIconColor={colors.text}
            style={pickerText}
            itemStyle={{ color: colors.text }}
          >
            <Picker.Item label="Select club" value="" color={colors.text} />
            {clubs.map((club) => (
              <Picker.Item key={club.id} label={club.name} value={club.name} color={colors.text} />
            ))}
          </Picker>
        </TView>

        {/* Date (web-friendly) */}
        <Text style={label}>Date</Text>
        {Platform.OS === 'web' ? (
          <TView style={[sectionCard, { paddingVertical: 6 }]}>
            <TView style={{ flexDirection: 'row', gap: 8 }}>
              <Picker
                selectedValue={date.getFullYear()}
                onValueChange={(v) => webSetDatePart('year', Number(v))}
                dropdownIconColor={colors.text}
                style={[pickerText, { flex: 1 }]}
                itemStyle={{ color: colors.text }}
              >
                {years.map((y) => (
                  <Picker.Item key={y} label={`${y}`} value={y} color={colors.text} />
                ))}
              </Picker>

              <Picker
                selectedValue={date.getMonth()}
                onValueChange={(v) => webSetDatePart('month', Number(v))}
                dropdownIconColor={colors.text}
                style={[pickerText, { flex: 1 }]}
                itemStyle={{ color: colors.text }}
              >
                {months.map((m) => (
                  <Picker.Item key={m} label={`${m + 1}`} value={m} color={colors.text} />
                ))}
              </Picker>

              <Picker
                selectedValue={date.getDate()}
                onValueChange={(v) => webSetDatePart('day', Number(v))}
                dropdownIconColor={colors.text}
                style={[pickerText, { flex: 1 }]}
                itemStyle={{ color: colors.text }}
              >
                {daysInMonth.map((d) => (
                  <Picker.Item key={d} label={`${d}`} value={d} color={colors.text} />
                ))}
              </Picker>
            </TView>
          </TView>
        ) : (
          <>
            <Button title={date.toLocaleDateString()} onPress={() => setShowDatePicker(true)} variant="secondary" />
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
          </>
        )}

        {/* Time (web-friendly) */}
        <Text style={label}>Start Time</Text>
        {Platform.OS === 'web' ? (
          <TView style={[sectionCard, { paddingVertical: 6 }]}>
            <TView style={{ flexDirection: 'row', gap: 8 }}>
              <Picker
                selectedValue={time.getHours()}
                onValueChange={(v) => webSetTimePart('hour', Number(v))}
                dropdownIconColor={colors.text}
                style={[pickerText, { flex: 1 }]}
                itemStyle={{ color: colors.text }}
              >
                {hours.map((h) => (
                  <Picker.Item key={h} label={`${h.toString().padStart(2, '0')}`} value={h} color={colors.text} />
                ))}
              </Picker>

              <Picker
                selectedValue={
                  minuteSteps.includes(time.getMinutes())
                    ? time.getMinutes()
                    : minuteSteps[0]
                }
                onValueChange={(v) => webSetTimePart('minute', Number(v))}
                dropdownIconColor={colors.text}
                style={[pickerText, { flex: 1 }]}
                itemStyle={{ color: colors.text }}
              >
                {minuteSteps.map((m) => (
                  <Picker.Item key={m} label={`${m.toString().padStart(2, '0')}`} value={m} color={colors.text} />
                ))}
              </Picker>
            </TView>
          </TView>
        ) : (
          <>
            <Button
              title={time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              onPress={() => setShowTimePicker(true)}
              variant="secondary"
            />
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
          </>
        )}

        {/* Max Players */}
        <Text style={label}>Max Players</Text>
        <TView style={sectionCard}>
          <Picker
            selectedValue={maxPlayers}
            onValueChange={(val) => setMaxPlayers(Number(val))}
            dropdownIconColor={colors.text}
            style={pickerText}
            itemStyle={{ color: colors.text }}
          >
            {[8, 12, 16, 20].map((num) => (
              <Picker.Item key={num} label={`${num}`} value={num} color={colors.text} />
            ))}
          </Picker>
        </TView>

        <Button title="Create Event" onPress={handleCreate} style={{ marginTop: 20 }} />
      </TScrollView>
    </Screen>
  );
}
