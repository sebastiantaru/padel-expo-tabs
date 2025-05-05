import { Text } from '@/components/Themed'; // ✅ Use themed component
import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/ctx'; // Use path alias if configured

export default function AppLayout() {
  const { session, isLoading } = useSession();

  if (isLoading) {
    return <Text>Loading...</Text>; // Or a splash screen component
  }

  if (!session) {
    // return <Redirect href="../sign-in" />;
    return <Redirect href="/sign-in" />;
  }

//   return <Stack />;
return (
    <Stack>
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false, // ✅ disables extra header
        }}
      />
    </Stack>
  );
}
