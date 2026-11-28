import { useCallback, useEffect, useState } from 'react';
import { playSwoosh, setAudioMuted } from '../../lib/audio';
import { setHapticsEnabled, vibrate } from '../../lib/haptics';
import { useWakeLock } from '../../lib/wakeLock';
import { GameOverScreen } from './components/GameOverScreen';
import { RulesModal } from './components/RulesModal';
import { SetupScreen } from './components/SetupScreen';
import { TurnBoardScreen } from './components/TurnBoardScreen';
import { TurnReviewScreen } from './components/TurnReviewScreen';
import {
  dealSingleCard,
  getDeckStats,
  resetUsedWords,
} from './engine/deck';
import {
  applyTurnScore,
  buildLiveSlots,
  computeTurnPoints,
  createInitialTeams,
  getTurnMetadata,
  isMatchComplete,
  moveRackSlot,
  toggleReviewSlotStatus,
} from './engine/gameEngine';
import {
  TEAM_PALETTE,
  type DealtCard,
  type Difficulty,
  type GameConfig,
  type GamePhase,
  type LiveSlot,
  type Team,
  type TurnRecord,
} from './engine/types';
import './RapidCharades.css';

interface RapidCharadesAppProps {
  onBackToHub: () => void;
}

type RackSlots = [
  DealtCard | null,
  DealtCard | null,
  DealtCard | null,
  DealtCard | null,
];

const EMPTY_RACK_SLOTS: RackSlots = [null, null, null, null];

export function RapidCharadesApp({ onBackToHub }: RapidCharadesAppProps) {
  const [phase, setPhase] = useState<GamePhase>('setup');
  const [showRules, setShowRules] = useState(false);

  const [teams, setTeams] = useState<Team[]>(() => createInitialTeams(2));
  const [config, setConfig] = useState<GameConfig>({
    roundsPerTeam: null,
    speedPreset: 'classic',
    soundEnabled: true,
    hapticsEnabled: true,
  });

  const [totalRoundsPlanned, setTotalRoundsPlanned] = useState<number | null>(
    null,
  );
  const [turnIndex, setTurnIndex] = useState(0);
  const [history, setHistory] = useState<TurnRecord[]>([]);

  const [rackCards, setRackCards] = useState<RackSlots>(EMPTY_RACK_SLOTS);
  const [liveSlots, setLiveSlots] = useState<LiveSlot[]>([]);
  const [deckStats, setDeckStats] = useState(() => getDeckStats());

  useWakeLock(phase === 'countdown' || phase === 'live');

  useEffect(() => {
    setAudioMuted(!config.soundEnabled);
  }, [config.soundEnabled]);

  useEffect(() => {
    setHapticsEnabled(config.hapticsEnabled);
  }, [config.hapticsEnabled]);

  const { roundNumber, teamIndex } = getTurnMetadata(turnIndex, teams.length);
  const activeTeam = teams[teamIndex] ?? teams[0];

  const handleUpdateTeamName = (teamId: string, name: string) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, name } : t)),
    );
  };

  const handleAddTeam = () => {
    setTeams((prev) => {
      if (prev.length >= TEAM_PALETTE.length) return prev;
      const palette = TEAM_PALETTE[prev.length];
      return [
        ...prev,
        {
          id: `team-${Date.now()}`,
          name: palette.defaultName,
          color: palette.color,
          score: 0,
        },
      ];
    });
  };

  const handleRemoveTeam = (teamId: string) => {
    setTeams((prev) =>
      prev.length <= 2 ? prev : prev.filter((t) => t.id !== teamId),
    );
  };

  const handleUpdateConfig = (patch: Partial<GameConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDeck = () => {
    resetUsedWords();
    setDeckStats(getDeckStats());
  };

  const startFreshMatch = (keepTeams: boolean) => {
    setTeams((prev) =>
      (keepTeams ? prev : createInitialTeams(2)).map((t, idx) => ({
        ...t,
        name:
          t.name.trim() || TEAM_PALETTE[idx]?.defaultName || `Team ${idx + 1}`,
        score: 0,
      })),
    );
    setTotalRoundsPlanned(config.roundsPerTeam);
    setTurnIndex(0);
    setHistory([]);
    setRackCards(EMPTY_RACK_SLOTS);
    setLiveSlots([]);
    setPhase('draw');
  };

  const handleDealSlot = (slotIndex: number, diff: Difficulty) => {
    const excludeWords = rackCards
      .filter((c): c is DealtCard => c !== null)
      .flatMap((c) => c.options);
    const card = dealSingleCard(diff, { excludeWords });
    setDeckStats(getDeckStats());
    setRackCards((prev) => {
      const next = [...prev] as RackSlots;
      next[slotIndex] = card;
      return next;
    });
    playSwoosh();
    vibrate(15);
  };

  const handleFlipSlot = (slotIndex: number) => {
    setRackCards((prev) => {
      const target = prev[slotIndex];
      if (!target) return prev;
      const next = [...prev] as RackSlots;
      next[slotIndex] = {
        ...target,
        chosenIndex: target.chosenIndex === 1 ? 0 : 1,
      };
      return next;
    });
    playSwoosh();
    vibrate(10);
  };

  const handleMoveSlot = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setRackCards((prev) => moveRackSlot(prev, fromIndex, toIndex) as RackSlots);
    playSwoosh();
    vibrate(15);
  };

  const handleStartCountdown = () => {
    if (rackCards.some((c) => c === null)) return;
    setLiveSlots(buildLiveSlots(rackCards as DealtCard[], config.speedPreset));
    setPhase('countdown');
  };

  const handleCountdownComplete = useCallback(() => {
    setPhase('live');
  }, []);

  const handleTurnFinished = useCallback((finalSlots: LiveSlot[]) => {
    setLiveSlots(finalSlots);
    setPhase('review');
  }, []);

  const handleToggleReviewSlot = (slotId: string) => {
    setLiveSlots((prev) => toggleReviewSlotStatus(prev, slotId));
  };

  const handleConfirmTurn = (finishMatch = false) => {
    const pointsEarned = computeTurnPoints(liveSlots);
    const updatedTeams = applyTurnScore(teams, activeTeam.id, pointsEarned);
    const nextTurnIndex = turnIndex + 1;

    setTeams(updatedTeams);
    setHistory((prev) => [
      ...prev,
      {
        turnNumber: nextTurnIndex,
        roundNumber,
        teamId: activeTeam.id,
        slots: liveSlots,
        pointsEarned,
      },
    ]);

    if (
      finishMatch ||
      isMatchComplete(nextTurnIndex, teams.length, totalRoundsPlanned)
    ) {
      setPhase('gameover');
    } else {
      setTurnIndex(nextTurnIndex);
      setRackCards(EMPTY_RACK_SLOTS);
      setLiveSlots([]);
      setPhase('draw');
    }
  };

  const handleEndMatch = () => {
    if (history.length > 0) {
      setPhase('gameover');
    } else {
      setPhase('setup');
    }
  };

  const handlePlayTiebreaker = () => {
    const completedTurns = history.length;
    setTotalRoundsPlanned(Math.floor(completedTurns / teams.length) + 1);
    setTurnIndex(completedTurns);
    setRackCards(EMPTY_RACK_SLOTS);
    setLiveSlots([]);
    setPhase('draw');
  };

  return (
    <div className="page-shell page-shell--narrow">
      {phase === 'setup' && (
        <SetupScreen
          teams={teams}
          config={config}
          deckStats={deckStats}
          onUpdateTeamName={handleUpdateTeamName}
          onAddTeam={handleAddTeam}
          onRemoveTeam={handleRemoveTeam}
          onUpdateConfig={handleUpdateConfig}
          onResetDeck={handleResetDeck}
          onStartGame={() => startFreshMatch(true)}
          onOpenRules={() => setShowRules(true)}
          onBackToHub={onBackToHub}
        />
      )}

      {(phase === 'draw' || phase === 'countdown' || phase === 'live') && (
        <TurnBoardScreen
          key={`turn-${turnIndex}`}
          mode={phase}
          activeTeam={activeTeam}
          slots={rackCards}
          speedPreset={config.speedPreset}
          initialLiveSlots={liveSlots}
          onDealSlot={handleDealSlot}
          onFlipSlot={handleFlipSlot}
          onMoveSlot={handleMoveSlot}
          onStartCountdown={handleStartCountdown}
          onCountdownComplete={handleCountdownComplete}
          onTurnFinished={handleTurnFinished}
          onEndMatch={handleEndMatch}
        />
      )}

      {phase === 'review' && (
        <TurnReviewScreen
          activeTeam={activeTeam}
          teams={teams}
          slots={liveSlots}
          isEndless={totalRoundsPlanned === null}
          isLastTurnOfMatch={isMatchComplete(
            turnIndex + 1,
            teams.length,
            totalRoundsPlanned,
          )}
          onToggleSlot={handleToggleReviewSlot}
          onConfirmTurn={() => handleConfirmTurn(false)}
          onFinishMatch={() => handleConfirmTurn(true)}
        />
      )}

      {phase === 'gameover' && (
        <GameOverScreen
          teams={teams}
          history={history}
          onPlayTiebreaker={handlePlayTiebreaker}
          onPlayAgain={() => startFreshMatch(true)}
          onChangeSetup={() => setPhase('setup')}
          onBackToHub={onBackToHub}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
