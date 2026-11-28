import {
  SPEED_SCHEDULES,
  TEAM_PALETTE,
  type DealtCard,
  type LiveSlot,
  type SpeedPreset,
  type Team,
  type TurnRecord,
} from './types';

export function createInitialTeams(count = 2): Team[] {
  return TEAM_PALETTE.slice(0, Math.max(2, Math.min(4, count))).map(
    (entry, index) => ({
      id: `team-${index + 1}`,
      name: entry.defaultName,
      color: entry.color,
      score: 0,
    }),
  );
}

export function buildLiveSlots(
  cards: DealtCard[],
  speedPreset: SpeedPreset,
): LiveSlot[] {
  const schedule = SPEED_SCHEDULES[speedPreset].dropAtSec;
  return cards.map((card, index) => {
    const word = card.options[card.chosenIndex ?? 0];
    return {
      id: card.id,
      difficulty: card.difficulty,
      points: card.points,
      word,
      dropAtSec: schedule[index],
      status: 'active',
    };
  });
}

export function computeTurnPoints(slots: readonly LiveSlot[]): number {
  return slots.reduce(
    (sum, slot) => (slot.status === 'snatched' ? sum + slot.points : sum),
    0,
  );
}

export function toggleReviewSlotStatus(
  slots: readonly LiveSlot[],
  slotId: string,
): LiveSlot[] {
  return slots.map((slot) => {
    if (slot.id !== slotId) return slot;
    return {
      ...slot,
      status: slot.status === 'snatched' ? 'swallowed' : 'snatched',
    };
  });
}

export function reorderCards(
  cards: readonly DealtCard[],
  index: number,
  direction: 'up' | 'down',
): DealtCard[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= cards.length) return [...cards];
  const copy = [...cards];
  const [moved] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, moved);
  return copy;
}

export function moveRackSlot<T>(
  slots: readonly (T | null)[],
  fromIndex: number,
  toIndex: number,
): (T | null)[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    fromIndex >= slots.length ||
    toIndex < 0 ||
    toIndex >= slots.length ||
    slots[fromIndex] === null
  ) {
    return [...slots];
  }

  const copy = [...slots];
  if (copy[toIndex] === null) {
    copy[toIndex] = copy[fromIndex];
    copy[fromIndex] = null;
    return copy;
  }

  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function applyTurnScore(
  teams: readonly Team[],
  teamId: string,
  pointsEarned: number,
): Team[] {
  return teams.map((team) =>
    team.id === teamId ? { ...team, score: team.score + pointsEarned } : team,
  );
}

export function getTurnMetadata(turnIndex: number, teamCount: number) {
  const roundNumber = Math.floor(turnIndex / teamCount) + 1;
  const teamIndex = turnIndex % teamCount;
  return { roundNumber, teamIndex };
}

export function isMatchComplete(
  completedTurns: number,
  teamCount: number,
  roundsPerTeam: number | null,
): boolean {
  if (roundsPerTeam === null) return false;
  return completedTurns >= teamCount * roundsPerTeam;
}

export interface MatchSummary {
  rankedTeams: Team[];
  leaders: Team[];
  isTie: boolean;
  closestSnatch: {
    word: string;
    teamName: string;
    remainingSec: number;
  } | null;
  hardWordsSnatched: number;
  perfectSweeps: number;
}

export function summarizeMatch(
  teams: readonly Team[],
  history: readonly TurnRecord[],
): MatchSummary {
  const rankedTeams = [...teams].sort((a, b) => b.score - a.score);
  const topScore = rankedTeams[0]?.score ?? 0;
  const leaders = rankedTeams.filter((t) => t.score === topScore);
  const isTie = leaders.length > 1;

  const teamNameById = new Map(teams.map((t) => [t.id, t.name]));

  let closestSnatch: MatchSummary['closestSnatch'] = null;
  let hardWordsSnatched = 0;
  let perfectSweeps = 0;

  for (const turn of history) {
    const allSnatched =
      turn.slots.length === 4 &&
      turn.slots.every((s) => s.status === 'snatched');
    if (allSnatched) {
      perfectSweeps += 1;
    }

    for (const slot of turn.slots) {
      if (slot.status !== 'snatched') continue;
      if (slot.difficulty === 'hard') {
        hardWordsSnatched += 1;
      }
      if (
        typeof slot.remainingAtSnatchSec === 'number' &&
        (closestSnatch === null ||
          slot.remainingAtSnatchSec < closestSnatch.remainingSec)
      ) {
        closestSnatch = {
          word: slot.word,
          teamName: teamNameById.get(turn.teamId) ?? 'Team',
          remainingSec: slot.remainingAtSnatchSec,
        };
      }
    }
  }

  return {
    rankedTeams,
    leaders,
    isTie,
    closestSnatch,
    hardWordsSnatched,
    perfectSweeps,
  };
}
