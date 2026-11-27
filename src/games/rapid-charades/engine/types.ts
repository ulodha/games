export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTY_POINTS: Record<Difficulty, 1 | 2 | 3> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export type SpeedPreset = 'fast' | 'classic' | 'relaxed';

export const SPEED_SCHEDULES: Record<
  SpeedPreset,
  {
    label: string;
    totalSec: number;
    dropAtSec: [number, number, number, number];
    description: string;
  }
> = {
  fast: {
    label: 'Fast',
    totalSec: 22,
    dropAtSec: [7, 12, 17, 22],
    description: '7s / 12s / 17s / 22s',
  },
  classic: {
    label: 'Classic',
    totalSec: 30,
    dropAtSec: [10, 16.5, 23, 30],
    description: '10s / 16.5s / 23s / 30s',
  },
  relaxed: {
    label: 'Relaxed',
    totalSec: 42,
    dropAtSec: [14, 23, 32, 42],
    description: '14s / 23s / 32s / 42s',
  },
};

export interface DealtCard {
  id: string;
  difficulty: Difficulty;
  points: 1 | 2 | 3;
  options: [string, string];
  chosenIndex: 0 | 1 | null;
}

export type SlotStatus = 'active' | 'snatched' | 'swallowed';

export interface LiveSlot {
  id: string;
  difficulty: Difficulty;
  points: 1 | 2 | 3;
  word: string;
  dropAtSec: number;
  status: SlotStatus;
  snatchedAtSec?: number;
  remainingAtSnatchSec?: number;
}

export interface Team {
  id: string;
  name: string;
  color: string;
  score: number;
}

export interface TurnRecord {
  turnNumber: number;
  roundNumber: number;
  teamId: string;
  slots: LiveSlot[];
  pointsEarned: number;
}

export interface GameConfig {
  roundsPerTeam: number;
  speedPreset: SpeedPreset;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

export type GamePhase =
  | 'setup'
  | 'handoff'
  | 'draw'
  | 'pick'
  | 'countdown'
  | 'live'
  | 'review'
  | 'gameover';

export const TEAM_PALETTE = [
  { defaultName: 'Team Red', color: '#E11D48' },
  { defaultName: 'Team Blue', color: '#2563EB' },
  { defaultName: 'Team Green', color: '#059669' },
  { defaultName: 'Team Purple', color: '#7C3AED' },
] as const;
