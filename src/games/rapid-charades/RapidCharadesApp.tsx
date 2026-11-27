import { useCallback, useEffect, useState } from 'react';
import { playTick, setAudioMuted } from '../../lib/audio';
import { setHapticsEnabled, vibrate } from '../../lib/haptics';
import { useWakeLock } from '../../lib/wakeLock';
import { CountdownOverlay } from './components/CountdownOverlay';
import { DrawSlotsScreen } from './components/DrawSlotsScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { HandoffScreen } from './components/HandoffScreen';
import { LiveRackScreen } from './components/LiveRackScreen';
import { RulesModal } from './components/RulesModal';
import { SetupScreen } from './components/SetupScreen';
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
    roundsPerTeam: 4,
    speedPreset: 'classic',
    soundEnabled: true,
    hapticsEnabled: true,
  });

  const [totalRoundsPlanned, setTotalRoundsPlanned] = useState(4);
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
    setPhase('handoff');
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
    playTick(false);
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
    playTick(false);
    vibrate(10);
  };

  const handleMoveSlot = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setRackCards((prev) => moveRackSlot(prev, fromIndex, toIndex) as RackSlots);
    playTick(false);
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

  const handleConfirmTurn = () => {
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

    if (isMatchComplete(nextTurnIndex, teams.length, totalRoundsPlanned)) {
      setPhase('gameover');
    } else {
      setTurnIndex(nextTurnIndex);
      setRackCards(EMPTY_RACK_SLOTS);
      setLiveSlots([]);
      setPhase('handoff');
    }
  };

  const handlePlayTiebreaker = () => {
    setTotalRoundsPlanned((prev) => prev + 1);
    setTurnIndex((prev) => prev + 1);
    setRackCards(EMPTY_RACK_SLOTS);
    setLiveSlots([]);
    setPhase('handoff');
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

      {phase === 'handoff' && (
        <HandoffScreen
          roundNumber={roundNumber}
          totalRounds={totalRoundsPlanned}
          turnInMatch={turnIndex + 1}
          totalTurns={teams.length * totalRoundsPlanned}
          teams={teams}
          activeTeam={activeTeam}
          soundEnabled={config.soundEnabled}
          onToggleSound={() =>
            handleUpdateConfig({ soundEnabled: !config.soundEnabled })
          }
          onOpenRules={() => setShowRules(true)}
          onExitGame={() => setPhase('setup')}
          onReadyToDraw={() => {
            setRackCards(EMPTY_RACK_SLOTS);
            setPhase('draw');
          }}
        />
      )}

      {phase === 'draw' && (
        <DrawSlotsScreen
          activeTeam={activeTeam}
          slots={rackCards}
          speedPreset={config.speedPreset}
          onDealSlot={handleDealSlot}
          onFlipSlot={handleFlipSlot}
          onMoveSlot={handleMoveSlot}
          onStartTimer={handleStartCountdown}
        />
      )}

      {phase === 'countdown' && (
        <CountdownOverlay
          activeTeam={activeTeam}
          onComplete={handleCountdownComplete}
        />
      )}

      {phase === 'live' && (
        <LiveRackScreen
          activeTeam={activeTeam}
          initialSlots={liveSlots}
          onTurnFinished={handleTurnFinished}
        />
      )}

      {phase === 'review' && (
        <TurnReviewScreen
          activeTeam={activeTeam}
          teams={teams}
          slots={liveSlots}
          isLastTurnOfMatch={isMatchComplete(
            turnIndex + 1,
            teams.length,
            totalRoundsPlanned,
          )}
          onToggleSlot={handleToggleReviewSlot}
          onConfirmTurn={handleConfirmTurn}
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
