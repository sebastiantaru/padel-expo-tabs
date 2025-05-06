import { Text } from '@/components/Themed'; // ✅ Use themed component
import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/ctx'; // Use path alias if configured

export default function AppLayout() {
  // const { session, isLoading, playerProfile } = useSession();
  const { session, isLoading } = useSession();

  if (isLoading) {
    return <Text>Loading...</Text>; // Or a splash screen component
  }

  if (!session) {
    // return <Redirect href="../sign-in" />;
    return <Redirect href="/sign-in" />;
  }

  /* if (playerProfile && !playerProfile.profileCompleted) {
    return <Redirect href="/edit-profile" />;
  } */

  /* if (!playerProfile) {
    return <Text>Loading profile...</Text>; // temporary UI until profile is ready
  }
  // ✅ Wait until playerProfile is loaded before redirecting
  if (playerProfile && !playerProfile.profileCompleted) {
    return <Redirect href="/edit-profile" />;
  } */

  //   return <Stack />;
  return (
    <Stack>
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false, // ✅ disables extra header
        }}
      />
      {/* <Stack.Screen
        name="edit-profile"
        options={{
          title: 'Edit Profile',
        }}
      /> */}
    </Stack>
  );
}
