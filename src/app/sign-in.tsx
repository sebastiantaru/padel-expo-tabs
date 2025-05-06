import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { TextInput, Pressable } from 'react-native';
import { useSession } from '@/ctx';
import Link from 'expo-router/link';

export default function SignIn() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    try {
      await signIn(email, password);
      router.replace('/');
    } catch (err) {
      setError('Sign-in failed. Please check your credentials.');
      console.error(err);
    }
  };

  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Text style={GlobalStyles.title}>Sign In</Text>

        {error && <Text style={{ color: 'red', marginVertical: 10 }}>{error}</Text>}

        <TextInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={{
            backgroundColor: '#fff',
            color: '#000',
            borderColor: '#ccc',
            borderWidth: 1,
            borderRadius: 6,
            padding: 10,
            marginBottom: 15,
          }}
        />

        <TextInput
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={{
            backgroundColor: '#fff',
            color: '#000',
            borderColor: '#ccc',
            borderWidth: 1,
            borderRadius: 6,
            padding: 10,
            marginBottom: 30,
          }}
        />

        <Pressable onPress={handleSignIn}>
          <Text style={{ fontSize: 18, color: '#2e78b7', fontWeight: 'bold', textAlign: 'center' }}>
            Sign In
          </Text>
        </Pressable>
        <Link href="/sign-up">
  <Text style={{ marginTop: 20, textAlign: 'center', color: '#2e78b7' }}>
    Don't have an account? Sign up
  </Text>
</Link>

      </View>
    </Screen>
  );
}
