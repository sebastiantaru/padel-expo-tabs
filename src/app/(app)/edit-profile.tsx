import React, { useState, useEffect } from 'react';
// import { TextInput, Pressable, Alert } from 'react-native';
// import { TextInput, Pressable, Alert, StyleSheet } from 'react-native';
import { TextInput, Pressable, Alert, StyleSheet, Platform, ActionSheetIOS, Modal, View as RNView, TouchableOpacity } from 'react-native';

// import RNPickerSelect from 'react-native-picker-select';

import { doc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import { Text, View } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { db } from '@/firebaseConfig';
import { useSession } from '@/ctx';
// import { Ionicons } from '@expo/vector-icons';


export default function EditProfileScreen() {
    const { session, playerProfile } = useSession();
    const router = useRouter();
  
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [gender, setGender] = useState('');
    const [hand, setHand] = useState('');
    const [tshirtSize, setTshirtSize] = useState('');
  
    const [modalVisible, setModalVisible] = useState('');
  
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
          name,
          phone,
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
  
    const handleSelect = (field: string, options: string[], setter: (val: string) => void) => {
      if (Platform.OS === 'ios') {
        ActionSheetIOS.showActionSheetWithOptions(
          {
            options: [...options, 'Cancel'],
            cancelButtonIndex: options.length,
          },
          buttonIndex => {
            if (buttonIndex !== options.length) {
              setter(options[buttonIndex]);
            }
          }
        );
      } else {
        setModalVisible(field);
      }
    };
  
    const inputStyle = {
      backgroundColor: '#fff',
      color: '#000',
      borderColor: '#ccc',
      borderWidth: 1,
      borderRadius: 6,
      padding: 10,
      marginBottom: 15,
    };
  
    const PickerField = ({ label, value, onPress }: { label: string, value: string, onPress: () => void }) => (
      <TouchableOpacity onPress={onPress} style={inputStyle}>
        <Text style={{ color: value ? '#000' : '#888' }}>{value || label}</Text>
      </TouchableOpacity>
    );
  
    return (
      <Screen>
        <View style={{ padding: 20 }}>
          <Text style={GlobalStyles.title}>Edit Profile</Text>
  
          <TextInput
            placeholder="Full Name"
            value={name}
            onChangeText={setName}
            placeholderTextColor="#888"
            style={inputStyle}
          />
  
          <TextInput
            placeholder="Phone Number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholderTextColor="#888"
            style={inputStyle}
          />
  
          <PickerField
            label="Select Gender"
            value={gender}
            onPress={() => handleSelect('gender', ['Male', 'Female', 'Prefer not to mention'], setGender)}
          />
  
          <PickerField
            label="Select Hand"
            value={hand}
            onPress={() => handleSelect('hand', ['Left', 'Right'], setHand)}
          />
  
          <PickerField
            label="Select T-shirt Size"
            value={tshirtSize}
            onPress={() => handleSelect('tshirtSize', ['XS', 'S', 'M', 'L', 'XL', 'XXL'], setTshirtSize)}
          />
  
          <Pressable onPress={handleSave}>
            <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold', textAlign: 'center' }}>
              Save Profile
            </Text>
          </Pressable>
  
          {/* Android fallback modal could go here if needed */}
        </View>
      </Screen>
    );
  }
  
  const styles = StyleSheet.create({});