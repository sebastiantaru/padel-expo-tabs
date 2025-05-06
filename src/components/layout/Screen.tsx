// src\components\layout\Screen.tsx
import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  ViewStyle,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';

type ScreenProps = ScrollViewProps & {
  style?: ViewStyle;
  children: React.ReactNode;
  noScroll?: boolean;
};

export default function Screen({
  children,
  style,
  noScroll = false,
  ...scrollProps
}: ScreenProps) {
  const content = noScroll ? (
    <SafeAreaView style={[styles.safe, style]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  ) : (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, style]}
          keyboardShouldPersistTaps="handled"
          {...scrollProps}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  return content;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
});
