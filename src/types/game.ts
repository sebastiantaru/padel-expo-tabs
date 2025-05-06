import { Timestamp } from 'firebase/firestore';

export type PlayerInfo = {
  uid: string;
  name: string;
};

export type Game = {
  id: string;
  createdBy: string;
  location: string;
  club: string;
  date: string; // format: YYYY-MM-DD
  startTime: string; // format: HH:mm
  endTime: string;   // format: HH:mm
  players: PlayerInfo[];
  reserves: PlayerInfo[];
  maxPlayers: number;
  status: 'open' | 'full' | 'canceled' | 'completed';
  notes?: string;
  level?: 'beginner' | 'intermediate' | 'advanced';
  visibility?: 'public' | 'private';
  createdAt: Timestamp;
};
