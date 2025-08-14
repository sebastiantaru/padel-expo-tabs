awesome — before you paste the other screens, here’s a quick “upgrade kit” so you can refactor any screen to the new theme in minutes and stay consistent.

What to do on every screen

Import the nav theme

import { useTheme } from '@react-navigation/native';


Prefer your Themed components

import { Text, View as TView, ScrollView as TScrollView } from '@/components/Themed';


Replace hard-coded colors

#2e78b7 → colors.primary

#ccc / #eee / #ddd → colors.border

#fff / #000 → colors.background or colors.text (whichever is appropriate)

Card backgrounds → colors.card

Pickers & Date/Time pickers
Always set:

<Picker
  style={{ color: colors.text }}
  itemStyle={{ color: colors.text }}
  dropdownIconColor={colors.text}
/>


For pressable “inputs”, use a card:

<TView style={{
  backgroundColor: colors.card,
  borderColor: colors.border,
  borderWidth: 1,
  borderRadius: 8,
  padding: 10
}}>
  <Text>{value}</Text>
</TView>


Buttons / spinners / links

<ActivityIndicator color={colors.primary} />
<Text style={{ color: colors.primary }}>Action</Text>


Separators

<TView style={{ height: 1, backgroundColor: colors.border, opacity: 0.7, marginVertical: 12 }} />


Headers/rows
If a row looks wrong in light mode, give it an explicit bg or make it transparent:

<TView style={{ backgroundColor: colors.background /* or 'transparent' */ }}>
  ...
</TView>

Tiny helpers you can reuse

Drop this file in src/styles/themeHelpers.ts:

import { Theme } from '@react-navigation/native';

export const makeCard = (colors: Theme['colors']) => ({
  backgroundColor: colors.card,
  borderColor: colors.border,
  borderWidth: 1,
  borderRadius: 12,
  padding: 12,
});

export const makeInput = (colors: Theme['colors']) => ({
  backgroundColor: colors.card,
  borderColor: colors.border,
  borderWidth: 1,
  borderRadius: 8,
  padding: 10,
});

export const labelStyle = (colors: Theme['colors']) => ({
  color: colors.text,
  marginTop: 14,
  marginBottom: 6,
});


Then in any screen:

const { colors } = useTheme();
const card = makeCard(colors);
const input = makeInput(colors);

Quick example refactor (pattern you can copy)

Before:

<View style={{ padding: 10, borderColor: '#ccc', borderWidth: 1 }}>
  <Text style={{ color: '#000' }}>Title</Text>
</View>


After:

import { useTheme } from '@react-navigation/native';
import { Text, View as TView } from '@/components/Themed';

const { colors } = useTheme();
<TView style={{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 8, padding: 10 }}>
  <Text>{/* colors handled by Themed.Text */}Title</Text>
</TView>

Project-wide nits to catch quickly

Find obvious hard-coded hexes:

ripgrep:

rg -n "#[0-9a-fA-F]{3,6}" src | rg -v "Colors\.|theme"


Look for raw View/ScrollView imports and switch to your Themed versions when you want auto bg:

rg -n "from 'react-native'" src | rg -n "View|ScrollView"


Any ActivityIndicator, ensure color={colors.primary}.

Paste the game details and Americano phases files whenever you’re ready, and I’ll inline-edit them to follow this pattern (and I’ll spot anything else that could bite on iOS dark mode like unreadable picker text or modals).