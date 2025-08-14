// src/app/(app)/(tabs)/account.tsx
import React from 'react';
import Screen from '@/components/layout/Screen';
import { Text, View as TView } from '@/components/Themed';
import { GlobalStyles } from '@/constants/GlobalStyles';
import { useSession } from '@/ctx';
import { Link } from 'expo-router';
import { useTheme } from '@react-navigation/native';
import { useAppTheme } from '@/ctx/ThemeContext';
import Button from '@/components/ui/Button';

export default function AccountScreen() {
  const { signOut, playerProfile } = useSession();
  const { colors } = useTheme();
  const { mode, resolved, toggleTheme } = useAppTheme();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Sign-out failed', err);
    }
  };

  // Small helpers
  const SectionCard: React.FC<React.PropsWithChildren> = ({ children }) => (
    <TView
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 12,
        padding: 14,
        marginTop: 12,
      }}
    >
      {children}
    </TView>
  );

  const Chip: React.FC<{ label: string }> = ({ label }) => {
    const isDark = mode === 'dark';
    return (
      <TView
        style={{
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: colors.primary,
          alignSelf: 'flex-start',
        }}
      >
        <Text
          style={{
            color: isDark ? '#000' : '#fff', // ✅ readable in both themes
            fontWeight: '700',
          }}
        >
          {label}
        </Text>
      </TView>
    );
  };

  return (
    <Screen>
      {/* Profile header */}
      <SectionCard>
        <TView style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {/* Optional avatar placeholder */}
          <TView
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.background,
              borderColor: colors.border,
              borderWidth: 1,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            accessibilityLabel="Profile avatar"
          >
            <Text style={{ fontWeight: '800' }}>
              {(playerProfile?.name || 'A').slice(0, 1).toUpperCase()}
            </Text>
          </TView>

          <TView style={{ flex: 1 }}>
            <Text style={[GlobalStyles.title, { marginBottom: 2 }]}>
              {playerProfile?.name || 'Account'}
            </Text>
            {/* <Text style={{ opacity: 0.8 }}>
              {playerProfile?.email || '—'}
            </Text> */}
          </TView>

          {typeof playerProfile?.elo === 'number' && (
            <Chip label={`ELO ${playerProfile.elo}`} />
          )}
        </TView>
      </SectionCard>

      {/* Quick links */}
      <SectionCard>
        {/* <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 8 }}>Account</Text> */}

        <Link href="/edit-profile" asChild>
          <Button title="Edit Profile" variant="secondary" fullWidth />
        </Link>

        <Link href="/preferred-clubs" asChild>
          <Button title="Preferred Clubs" variant="secondary" fullWidth style={{ marginTop: 10 }} />
        </Link>

        <Link href="/games-history" asChild>
          <Button title="My Game History" variant="secondary" fullWidth style={{ marginTop: 10 }} />
        </Link>
      </SectionCard>

      {/* Theme */}
      <SectionCard>
        <Text style={{ fontSize: 16, fontWeight: '600', marginBottom: 6 }}>Appearance</Text>
        <Text style={{ marginBottom: 10 }}>
          Current Theme: <Text style={{ fontWeight: '700' }}>{mode}</Text>{' '}
          <Text style={{ opacity: 0.8 }}>(resolved: {resolved})</Text>
        </Text>
        {/* Outline button is high-contrast on web/light/dark */}
        <Button title="Toggle Theme" variant="outline" onPress={toggleTheme} />
      </SectionCard>

      {/* Sign out */}
      <Button
        title="Sign Out"
        variant="danger"
        onPress={handleSignOut}
        fullWidth
        style={{ marginTop: 16 }}
        accessibilityLabel="Sign out of your account"
      />
    </Screen>
  );
}
