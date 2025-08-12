// src/components/modals/ScoreUpdateModal.tsx
import React, { useState } from 'react';
import {
  Modal,
  View,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { PlayerInfo } from '@/types/game';
import { Text, useThemeColor } from '../Themed';

export type ScoreUpdateModalProps = {
  visible: boolean;
  onClose: () => void;
  team1: PlayerInfo[];
  team2: PlayerInfo[];
  onConfirm: (score: { team1: number[]; team2: number[] }) => void;
};

export default function ScoreUpdateModal({ visible, onClose, team1, team2, onConfirm }: ScoreUpdateModalProps) {
  const [team1Scores, setTeam1Scores] = useState(['', '', '']);
  const [team2Scores, setTeam2Scores] = useState(['', '', '']);

  const background = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');

  const handleConfirm = () => {
    const parsedTeam1 = team1Scores.map(s => parseInt(s) || 0);
    const parsedTeam2 = team2Scores.map(s => parseInt(s) || 0);
    onConfirm({ team1: parsedTeam1, team2: parsedTeam2 });
    onClose();
  };

return (
  <Modal visible={visible} transparent animationType="slide">
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.overlay}
    >
      <ScrollView contentContainerStyle={[styles.modal, { backgroundColor: background }]}>
        <Text style={[styles.title, { color: textColor }]}>Enter Match Scores</Text>

        <View style={styles.teamsTable}>
          <View style={styles.teamColumn}>
            <Text style={[styles.teamTitle, { color: textColor }]}>Team 1</Text>
            {team1.map(p => (
              <Text key={p.uid} style={[styles.playerName, { color: textColor }]}>• {p.name}</Text>
            ))}
          </View>
          <View style={styles.teamColumn}>
            <Text style={[styles.teamTitle, { color: textColor }]}>Team 2</Text>
            {team2.map(p => (
              <Text key={p.uid} style={[styles.playerName, { color: textColor }]}>• {p.name}</Text>
            ))}
          </View>
        </View>

        {[0, 1, 2].map(i => (
          <View key={i} style={styles.setBlock}>
            <Text style={[styles.setLabel, { color: textColor }]}>Set {i + 1}</Text>
            <View style={styles.setRow}>
              <TextInput
                style={[styles.input, { color: textColor }]}
                keyboardType="numeric"
                placeholder="Team 1"
                placeholderTextColor="#888"
                value={team1Scores[i]}
                onChangeText={text => {
                  const next = [...team1Scores];
                  next[i] = text;
                  setTeam1Scores(next);
                }}
              />
              <TextInput
                style={[styles.input, { color: textColor }]}
                keyboardType="numeric"
                placeholder="Team 2"
                placeholderTextColor="#888"
                value={team2Scores[i]}
                onChangeText={text => {
                  const next = [...team2Scores];
                  next[i] = text;
                  setTeam2Scores(next);
                }}
              />
            </View>
          </View>
        ))}

        <View style={styles.actions}>
          <Pressable onPress={onClose} style={[styles.button, { backgroundColor: '#aaa' }]}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
          <Pressable onPress={handleConfirm} style={[styles.button, { backgroundColor: '#2e78b7' }]}>
            <Text style={styles.buttonText}>Save</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>
);

}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
  },
  modal: {
    margin: 20,
    borderRadius: 10,
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  teamsTable: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  teamColumn: {
    flex: 1,
    paddingHorizontal: 8,
  },
  teamTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
    textAlign: 'center',
  },
  playerName: {
    fontSize: 15,
    textAlign: 'center',
  },
  setBlock: {
    marginBottom: 16,
  },
  setLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  input: {
    flex: 1,
    marginHorizontal: 8,
    padding: 10,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
});
