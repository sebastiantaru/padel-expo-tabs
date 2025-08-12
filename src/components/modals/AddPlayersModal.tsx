// src/components/modals/AddPlayersModal.tsx
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text, View } from '@/components/Themed';
import { Player } from '@/types/player';

interface AddPlayersModalProps {
  visible: boolean;
  onClose: () => void;
  players: Player[];
  onConfirm: (selected: Player[]) => void;
}

export default function AddPlayersModal({ visible, onClose, players, onConfirm }: AddPlayersModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSelect = (uid: string) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const handleConfirm = () => {
    const selectedPlayers = players.filter(p => selectedIds.includes(p.uid));
    onConfirm(selectedPlayers);
    setSelectedIds([]);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide">
      <View style={styles.container}>
        <Text style={styles.title}>Select Players to Add</Text>

        <ScrollView style={{ flex: 1 }}>
          {players.sort((a, b) => a.name.localeCompare(b.name)).map(player => (
            <Pressable
              key={player.uid}
              onPress={() => toggleSelect(player.uid)}
              style={styles.playerItem}
            >
              <Text style={{ fontSize: 16 }}>
                {selectedIds.includes(player.uid) ? '✅' : '⬜️'} {player.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
          <Pressable onPress={onClose} style={styles.button}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
          <Pressable onPress={handleConfirm} style={[styles.button, { backgroundColor: '#2e78b7' }]}>
            <Text style={[styles.buttonText, { color: 'white' }]}>Add Selected</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  playerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#ccc',
  },
  button: {
    padding: 12,
    borderRadius: 6,
    backgroundColor: '#eee',
    minWidth: 100,
    alignItems: 'center',
  },
  buttonText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
});
