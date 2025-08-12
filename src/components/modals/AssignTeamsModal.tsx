// components/modals/AssignTeamsModal.tsx
import React, { useState } from 'react';
import { Modal, View, StyleSheet, Pressable, FlatList } from 'react-native';
import { Text, useThemeColor } from '../Themed';
import { PlayerInfo } from '@/types/game';

export type AssignTeamsModalProps = {
  visible: boolean;
  onClose: () => void;
  players: PlayerInfo[];
  onConfirm: (team1: PlayerInfo[], team2: PlayerInfo[]) => void;
};

export default function AssignTeamsModal({ visible, onClose, players, onConfirm }: AssignTeamsModalProps) {
  const [selected, setSelected] = useState<string[]>([]);

  const background = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');

  const toggleSelection = (uid: string) => {
    setSelected((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid].slice(0, 2)
    );
  };

  const handleConfirm = () => {
    const team1 = players.filter((p) => selected.includes(p.uid));
    const team2 = players.filter((p) => !selected.includes(p.uid));
    onConfirm(team1, team2);
    setSelected([]);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.overlay]}>
        <View style={[styles.modal, { backgroundColor: background }]}>
          <Text style={[styles.title, { color: textColor }]}>Assign Teams</Text>

          <Text style={[styles.subtitle, { color: textColor }]}>Select 2 players for Team 1</Text>
          <FlatList
            data={players}
            keyExtractor={(item) => item.uid}
            renderItem={({ item }) => (
              <Pressable onPress={() => toggleSelection(item.uid)}>
                <Text style={[styles.player, { color: textColor }, selected.includes(item.uid) && styles.selected]}>• {item.name}</Text>
              </Pressable>
            )}
          />

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={[styles.button, { backgroundColor: '#aaa' }]}> 
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={selected.length !== 2}
              style={[styles.button, { backgroundColor: selected.length === 2 ? '#2e78b7' : '#ccc' }]}
            >
              <Text style={styles.buttonText}>Start Game</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modal: {
    marginHorizontal: 20,
    borderRadius: 10,
    padding: 20,
    maxHeight: '80%',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 10,
  },
  player: {
    fontSize: 16,
    paddingVertical: 6,
  },
  selected: {
    fontWeight: 'bold',
    color: '#2e78b7',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  button: {
    flex: 1,
    marginHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
  },
});
