// src/app/(tabs)/_layout.tsx

// src/app/(app)/(tabs)/_layout.tsx
import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Tabs } from 'expo-router';
import { Pressable } from 'react-native';
import { useTheme } from '@react-navigation/native';
import { useSession } from '@/ctx';
import { useNavTheme } from '@/hooks/useNavTheme'; // 👈

function TabBarIcon(props: { name: React.ComponentProps<typeof FontAwesome>['name']; color: string; }) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

// export default function TabLayout() {
//   const { isAdmin } = useSession();
//   const { colors } = useTheme();

export default function TabLayout() {
  const { isAdmin } = useSession();
  const { colors } = useNavTheme(); // 👈 now typed with tabIconDefault/Selected

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tabIconSelected,
        tabBarInactiveTintColor: colors.tabIconDefault,
        headerShown: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon name="code" color={color} />,
          headerRight: () => (
            <Link href="/modal" asChild>
              <Pressable>
                {({ pressed }) => (
                  <FontAwesome
                    name="info-circle"
                    size={25}
                    color={colors.text}
                    style={{ marginRight: 15, opacity: pressed ? 0.5 : 1 }}
                  />
                )}
              </Pressable>
            </Link>
          ),
        }}
      />

      <Tabs.Screen
        name="new-game"
        options={{
          title: 'New Game',
          tabBarIcon: ({ color }) => <TabBarIcon name="plus-circle" color={color} />,
        }}
      />

      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color }) => <TabBarIcon name="code" color={color} />,
          headerRight: () =>
            isAdmin ? (
              <Link href="/admin-modal" asChild>
                <Pressable>
                  {({ pressed }) => (
                    <FontAwesome
                      name="wrench"
                      size={25}
                      color={colors.text}
                      style={{ marginRight: 15, opacity: pressed ? 0.5 : 1 }}
                    />
                  )}
                </Pressable>
              </Link>
            ) : null,
        }}
      />
    </Tabs>
  );
}

// import React from 'react';
// import FontAwesome from '@expo/vector-icons/FontAwesome';
// import { Link, Tabs } from 'expo-router';
// import { Pressable } from 'react-native';
// import { useTheme } from '@react-navigation/native'; // 👈 use nav theme
// import { useSession } from '@/ctx';
// import Colors from '@/constants/Colors';

// function TabBarIcon(props: { name: React.ComponentProps<typeof FontAwesome>['name']; color: string; }) {
//   return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
// }

// export default function TabLayout() {
//   const { isAdmin } = useSession();
//   const { colors, dark } = useTheme();
//   const colorScheme = dark ? 'dark' : 'light'; // keep your Colors[...] helper

//   return (
//     <Tabs
//       screenOptions={{
//         tabBarActiveTintColor: Colors[colorScheme].tint,
//         headerShown: true,
//       }}
//     >
//       <Tabs.Screen
//         name="index"
//         options={{
//           title: 'Home',
//           tabBarIcon: ({ color }) => <TabBarIcon name="code" color={color} />,
//           headerRight: () => (
//             <Link href="/modal" asChild>
//               <Pressable>
//                 {({ pressed }) => (
//                   <FontAwesome
//                     name="info-circle"
//                     size={25}
//                     color={colors.text}
//                     style={{ marginRight: 15, opacity: pressed ? 0.5 : 1 }}
//                   />
//                 )}
//               </Pressable>
//             </Link>
//           ),
//         }}
//       />
//       <Tabs.Screen
//         name="new-game"
//         options={{
//           title: 'New Game',
//           tabBarIcon: ({ color }) => <TabBarIcon name="plus-circle" color={color} />,
//         }}
//       />
//       <Tabs.Screen
//         name="account"
//         options={{
//           title: 'Account',
//           tabBarIcon: ({ color }) => <TabBarIcon name="code" color={color} />,
//           headerRight: () =>
//             isAdmin ? (
//               <Link href="/admin-modal" asChild>
//                 <Pressable>
//                   {({ pressed }) => (
//                     <FontAwesome
//                       name="wrench"
//                       size={25}
//                       color={colors.text}
//                       style={{ marginRight: 15, opacity: pressed ? 0.5 : 1 }}
//                     />
//                   )}
//                 </Pressable>
//               </Link>
//             ) : null,
//         }}
//       />
//     </Tabs>
//   );
// }
