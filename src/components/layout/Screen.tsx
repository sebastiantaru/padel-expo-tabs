import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  ScrollViewProps,
  StyleSheet,
  ViewStyle,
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
      {children}
    </SafeAreaView>
  ) : (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, style]}
        keyboardShouldPersistTaps="handled"
        {...scrollProps}
      >
        {children}
      </ScrollView>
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
