// src/app/(app)/edit-profile.tsx
// src/app/(app)/edit-profile.tsx
import React, { useState, useEffect } from 'react';
import {
  TextInput,
  Alert,
  StyleSheet,
  Platform,
  ActionSheetIOS,
  Modal,
  TouchableOpacity,
  ScrollView as RNScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { doc, updateDoc } from 'firebase/firestore';

import Screen from '@/components/layout/Screen';
import { Text, View as TView, ScrollView as TScroll } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { db } from '@/firebaseConfig';
import { useSession } from '@/ctx';
import { useTheme } from '@react-navigation/native';
import Button from '@/components/ui/Button';

type PickerFieldKey = 'gender' | 'hand' | 'tshirtSize';

const GENDER_OPTS = ['Male', 'Female', 'Prefer not to mention'];
const HAND_OPTS = ['Left', 'Right'];
const TSHIRT_OPTS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export default function EditProfileScreen() {
  const { session, playerProfile } = useSession();
  const router = useRouter();
  const { colors } = useTheme();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [hand, setHand] = useState('');
  const [tshirtSize, setTshirtSize] = useState('');

  // For Android/Web picker modal
  const [pickerVisible, setPickerVisible] = useState<false | PickerFieldKey>(false);

  useEffect(() => {
    if (playerProfile) {
      setName(playerProfile.name || '');
      setPhone(playerProfile.phone || '');
      setGender(playerProfile.gender || '');
      setHand(playerProfile.hand || '');
      setTshirtSize(playerProfile.tshirtSize || '');
    }
  }, [playerProfile]);

  const handleSave = async () => {
    if (!session) return;
    try {
      await updateDoc(doc(db, 'players', session), {
        name: name.trim(),
        phone: phone.trim(),
        gender,
        hand,
        tshirtSize,
        profileCompleted: true,
      });
      Alert.alert('Profile updated');
      router.replace('/');
    } catch (err) {
      console.error('Failed to update profile:', err);
      Alert.alert('Failed to update profile');
    }
  };

  const openPicker = (field: PickerFieldKey) => {
    const opts =
      field === 'gender' ? GENDER_OPTS : field === 'hand' ? HAND_OPTS : TSHIRT_OPTS;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...opts, 'Cancel'],
          cancelButtonIndex: opts.length,
          // userInterfaceStyle: 'automatic',
        },
        (idx) => {
          if (idx === opts.length) return;
          const val = opts[idx];
          if (field === 'gender') setGender(val);
          if (field === 'hand') setHand(val);
          if (field === 'tshirtSize') setTshirtSize(val);
        }
      );
    } else {
      setPickerVisible(field); // Android + Web => show our modal
    }
  };

  const selectFromModal = (val: string) => {
    if (!pickerVisible) return;
    if (pickerVisible === 'gender') setGender(val);
    if (pickerVisible === 'hand') setHand(val);
    if (pickerVisible === 'tshirtSize') setTshirtSize(val);
    setPickerVisible(false);
  };

  // Themed input styles
  const inputBox = {
    backgroundColor: colors.card,
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    marginBottom: 14,
  } as const;

  const label = { color: colors.text, marginBottom: 6, fontWeight: '600' } as const;

  const PickerField = ({
    labelText,
    value,
    onPress,
  }: {
    labelText: string;
    value: string;
    onPress: () => void;
  }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <TView style={inputBox}>
        <Text style={{ color: value ? colors.text : colors.border }}>
          {value || labelText}
        </Text>
      </TView>
    </TouchableOpacity>
  );

  const modalOptions =
    pickerVisible === 'gender'
      ? GENDER_OPTS
      : pickerVisible === 'hand'
      ? HAND_OPTS
      : TSHIRT_OPTS;

  return (
    <Screen>
      <TScroll contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text style={[GlobalStyles.title, { marginBottom: 12 }]}>Edit Profile</Text>

        <Text style={label}>Full Name</Text>
        <TextInput
          placeholder="Full Name"
          value={name}
          onChangeText={setName}
          placeholderTextColor={colors.border}
          style={inputBox}
        />

        <Text style={label}>Phone Number</Text>
        <TextInput
          placeholder="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholderTextColor={colors.border}
          style={inputBox}
        />

        <Text style={label}>Gender</Text>
        <PickerField
          labelText="Select Gender"
          value={gender}
          onPress={() => openPicker('gender')}
        />

        <Text style={label}>Playing Hand</Text>
        <PickerField
          labelText="Select Hand"
          value={hand}
          onPress={() => openPicker('hand')}
        />

        <Text style={label}>T-shirt Size</Text>
        <PickerField
          labelText="Select T-shirt Size"
          value={tshirtSize}
          onPress={() => openPicker('tshirtSize')}
        />

        <Button
          title="Save Profile"
          onPress={handleSave}
          fullWidth
          style={{ marginTop: 8 }}
          accessibilityLabel="Save profile changes"
        />
      </TScroll>

      {/* Android/Web themed picker modal */}
      <Modal
        visible={!!pickerVisible && Platform.OS !== 'ios'}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerVisible(false)}
      >
        <TView style={styles.backdrop}>
          <TView
            style={[
              styles.sheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 10 }}>
              Select an option
            </Text>

            <RNScrollView
              style={{ maxHeight: 320, alignSelf: 'stretch' }}
              contentContainerStyle={{ paddingVertical: 6 }}
            >
              {modalOptions.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  onPress={() => selectFromModal(opt)}
                  activeOpacity={0.7}
                >
                  <TView
                    style={{
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: colors.border,
                      marginBottom: 8,
                      backgroundColor: colors.background,
                    }}
                  >
                    <Text>{opt}</Text>
                  </TView>
                </TouchableOpacity>
              ))}
            </RNScrollView>

            <Button
              title="Cancel"
              variant="ghost"
              onPress={() => setPickerVisible(false)}
              fullWidth
              style={{ marginTop: 4 }}
            />
          </TView>
        </TView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
});
