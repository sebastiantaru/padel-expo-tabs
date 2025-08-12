// types/game.ts
import { Timestamp } from 'firebase/firestore';

export type PlayerInfo = {
  uid: string;
  name: string;
  elo?: number; // ✅ Add this
};

export type TeamAssignment = {
  team1: PlayerInfo[];
  team2: PlayerInfo[];
};

export type GameScore = {
  team1: number[];
  team2: number[];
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
  status: 'open' | 'full' | 'canceled' | 'completed' | 'in_progress';
  notes?: string;
  level?: 'beginner' | 'intermediate' | 'advanced';
  visibility?: 'public' | 'private';
  createdAt: Timestamp;
  name?: string; // ✅ Optional custom name/title for the game
  // ✅ New fields for match flow
  started?: boolean;
  teams?: TeamAssignment;
  score?: GameScore;
};
