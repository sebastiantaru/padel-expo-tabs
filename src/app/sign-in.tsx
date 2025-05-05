import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import Screen from '@/components/layout/Screen';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';

export default function SignIn() {
  const { signIn } = useSession();
  return (
    <Screen>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={GlobalStyles.title}>Welcome</Text>

        <Text
          onPress={() => {
            signIn();
            router.replace('/');
          }}
          style={{
            marginTop: 30,
            fontSize: 18,
            color: '#2e78b7',
            fontWeight: 'bold',
          }}
        >
          Tap to Sign In
        </Text>
      </View>
    </Screen>
  );
}