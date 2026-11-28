import { describe, expect, it } from 'vitest';
import {
  applyTurnScore,
  buildLiveSlots,
  computeTurnPoints,
  createInitialTeams,
  getTurnMetadata,
  isMatchComplete,
  moveRackSlot,
  reorderCards,
  summarizeMatch,
  toggleReviewSlotStatus,
} from '../gameEngine';
import { SPEED_SCHEDULES, type DealtCard, type TurnRecord } from '../types';

const sampleCards: DealtCard[] = [
  {
    id: 'c1',
    difficulty: 'easy',
    points: 1,
    options: ['Cat', 'Dog'],
    chosenIndex: 0,
  },
  {
    id: 'c2',
    difficulty: 'medium',
    points: 2,
    options: ['Pirate', 'Ninja'],
    chosenIndex: 1,
  },
  {
    id: 'c3',
    difficulty: 'hard',
    points: 3,
    options: ['Deja vu', 'Gravity'],
    chosenIndex: 0,
  },
  {
    id: 'c4',
    difficulty: 'easy',
    points: 1,
    options: ['Pizza', 'Taco'],
    chosenIndex: 1,
  },
];

describe('Rapid Charades game engine', () => {
  it('builds live slots with staggered drop times matching the speed preset', () => {
    const slots = buildLiveSlots(sampleCards, 'classic');
    expect(slots.map((s) => s.word)).toEqual([
      'Cat',
      'Ninja',
      'Deja vu',
      'Taco',
    ]);
    expect(slots.map((s) => s.dropAtSec)).toEqual(
      SPEED_SCHEDULES.classic.dropAtSec,
    );
    expect(slots.every((s) => s.status === 'active')).toBe(true);
  });

  it('computes turn points and toggles review statuses cleanly', () => {
    const slots = buildLiveSlots(sampleCards, 'fast').map((slot, idx) => ({
      ...slot,
      status: idx % 2 === 0 ? ('snatched' as const) : ('swallowed' as const),
    }));

    // c1 (1pt) + c3 (3pt) = 4pt
    expect(computeTurnPoints(slots)).toBe(4);

    // Flip c2 (2pt) from swallowed to snatched
    const toggled = toggleReviewSlotStatus(slots, 'c2');
    expect(computeTurnPoints(toggled)).toBe(6);
  });

  it('reorders cards up and down safely within bounds', () => {
    const movedUp = reorderCards(sampleCards, 2, 'up');
    expect(movedUp.map((c) => c.id)).toEqual(['c1', 'c3', 'c2', 'c4']);

    const clampedTop = reorderCards(sampleCards, 0, 'up');
    expect(clampedTop.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4']);
  });

  it('moves rack slots into empty slots by swap and occupied slots by shift', () => {
    const sparse = [sampleCards[0], null, sampleCards[2], null];
    const movedToEmpty = moveRackSlot(sparse, 0, 3);
    expect(movedToEmpty.map((c) => c?.id ?? null)).toEqual([
      null,
      null,
      'c3',
      'c1',
    ]);

    const full = [sampleCards[0], sampleCards[1], sampleCards[2], sampleCards[3]];
    const shifted = moveRackSlot(full, 0, 2);
    expect(shifted.map((c) => c?.id ?? null)).toEqual([
      'c2',
      'c3',
      'c1',
      'c4',
    ]);

    expect(moveRackSlot(sparse, 1, 2).map((c) => c?.id ?? null)).toEqual([
      'c1',
      null,
      'c3',
      null,
    ]);
  });

  it('tracks rounds, turn progression, tie detection, and match highlights', () => {
    let teams = createInitialTeams(2);
    expect(getTurnMetadata(0, 2)).toEqual({ roundNumber: 1, teamIndex: 0 });
    expect(getTurnMetadata(3, 2)).toEqual({ roundNumber: 2, teamIndex: 1 });
    expect(isMatchComplete(4, 2, 2)).toBe(true);
    expect(isMatchComplete(0, 2, null)).toBe(false);
    expect(isMatchComplete(20, 2, null)).toBe(false);

    teams = applyTurnScore(teams, 'team-1', 5);
    teams = applyTurnScore(teams, 'team-2', 5);

    const history: TurnRecord[] = [
      {
        turnNumber: 1,
        roundNumber: 1,
        teamId: 'team-1',
        pointsEarned: 5,
        slots: [
          {
            id: 's1',
            difficulty: 'hard',
            points: 3,
            word: 'Gravity',
            dropAtSec: 10,
            status: 'snatched',
            remainingAtSnatchSec: 0.4,
          },
          {
            id: 's2',
            difficulty: 'medium',
            points: 2,
            word: 'Pirate',
            dropAtSec: 16.5,
            status: 'snatched',
            remainingAtSnatchSec: 3.2,
          },
          {
            id: 's3',
            difficulty: 'easy',
            points: 1,
            word: 'Cat',
            dropAtSec: 23,
            status: 'swallowed',
          },
          {
            id: 's4',
            difficulty: 'easy',
            points: 1,
            word: 'Dog',
            dropAtSec: 30,
            status: 'swallowed',
          },
        ],
      },
    ];

    const summary = summarizeMatch(teams, history);
    expect(summary.isTie).toBe(true);
    expect(summary.hardWordsSnatched).toBe(1);
    expect(summary.perfectSweeps).toBe(0);
    expect(summary.closestSnatch).toEqual({
      word: 'Gravity',
      teamName: 'Team Red',
      remainingSec: 0.4,
    });
  });
});
