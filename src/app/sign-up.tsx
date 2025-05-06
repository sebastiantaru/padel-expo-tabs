import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { TextInput, Pressable } from 'react-native';
import { useSession } from '@/ctx';
import Link from 'expo-router/link';

export default function SignUp() {
  const { signUp } = useSession();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSignUp = async () => {
    try {
      await signUp(email, password, name);
      router.replace('/');
    } catch (err) {
      setError('Registration failed. Please try again.');
      console.error(err);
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

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Text style={GlobalStyles.title}>Create Account</Text>

        {error && <Text style={{ color: 'red', marginVertical: 10 }}>{error}</Text>}

        <TextInput
          placeholder="Full Name"
          placeholderTextColor="#888"
          value={name}
          onChangeText={setName}
          style={inputStyle}
        />

        <TextInput
          placeholder="Email Address"
          placeholderTextColor="#888"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={inputStyle}
        />

        <TextInput
          placeholder="Password (min 6 characters)"
          placeholderTextColor="#888"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={{ ...inputStyle, marginBottom: 30 }}
        />

        <Pressable onPress={handleSignUp}>
          <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold', textAlign: 'center' }}>
            Register
          </Text>
        </Pressable>

        <Link href="/sign-in">
          <Text style={{ marginTop: 20, textAlign: 'center', color: '#2e78b7' }}>
            Already have an account? Sign in
          </Text>
        </Link>
      </View>
    </Screen>
  );
}
