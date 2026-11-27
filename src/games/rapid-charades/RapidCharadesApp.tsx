import { useCallback, useEffect, useState } from 'react';
import { setAudioMuted } from '../../lib/audio';
import { setHapticsEnabled } from '../../lib/haptics';
import { useWakeLock } from '../../lib/wakeLock';
import { CountdownOverlay } from './components/CountdownOverlay';
import { DrawSlotsScreen } from './components/DrawSlotsScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { HandoffScreen } from './components/HandoffScreen';
import { LiveRackScreen } from './components/LiveRackScreen';
import { PickWordsScreen } from './components/PickWordsScreen';
import { RulesModal } from './components/RulesModal';
import { SetupScreen } from './components/SetupScreen';
import { TurnReviewScreen } from './components/TurnReviewScreen';
import {
  dealFourCards,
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
  reorderCards,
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

const EMPTY_SLOT_DIFFS: [
  Difficulty | null,
  Difficulty | null,
  Difficulty | null,
  Difficulty | null,
] = [null, null, null, null];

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

  const [slotDifficulties, setSlotDifficulties] = useState<
    [Difficulty | null, Difficulty | null, Difficulty | null, Difficulty | null]
  >(EMPTY_SLOT_DIFFS);
  const [dealtCards, setDealtCards] = useState<DealtCard[]>([]);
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
        name: t.name.trim() || TEAM_PALETTE[idx]?.defaultName || `Team ${idx + 1}`,
        score: 0,
      })),
    );
    setTotalRoundsPlanned(config.roundsPerTeam);
    setTurnIndex(0);
    setHistory([]);
    setSlotDifficulties(EMPTY_SLOT_DIFFS);
    setDealtCards([]);
    setLiveSlots([]);
    setPhase('handoff');
  };

  const handleSelectDifficulty = (slotIndex: number, diff: Difficulty) => {
    setSlotDifficulties((prev) => {
      const next = [...prev] as [
        Difficulty | null,
        Difficulty | null,
        Difficulty | null,
        Difficulty | null,
      ];
      next[slotIndex] = diff;
      return next;
    });
  };

  const handleDealCards = () => {
    if (slotDifficulties.some((d) => d === null)) return;
    const cards = dealFourCards(
      slotDifficulties as [Difficulty, Difficulty, Difficulty, Difficulty],
    );
    setDeckStats(getDeckStats());
    setDealtCards(cards);
    setPhase('pick');
  };

  const handleChooseWord = (cardId: string, optionIndex: 0 | 1) => {
    setDealtCards((prev) =>
      prev.map((card) =>
        card.id === cardId ? { ...card, chosenIndex: optionIndex } : card,
      ),
    );
  };

  const handleMoveCard = (index: number, direction: 'up' | 'down') => {
    setDealtCards((prev) => reorderCards(prev, index, direction));
  };

  const handleStartCountdown = () => {
    setLiveSlots(buildLiveSlots(dealtCards, config.speedPreset));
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
      setSlotDifficulties(EMPTY_SLOT_DIFFS);
      setDealtCards([]);
      setLiveSlots([]);
      setPhase('handoff');
    }
  };

  const handlePlayTiebreaker = () => {
    setTotalRoundsPlanned((prev) => prev + 1);
    setTurnIndex((prev) => prev + 1);
    setSlotDifficulties(EMPTY_SLOT_DIFFS);
    setDealtCards([]);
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
            setSlotDifficulties(EMPTY_SLOT_DIFFS);
            setPhase('draw');
          }}
        />
      )}

      {phase === 'draw' && (
        <DrawSlotsScreen
          activeTeam={activeTeam}
          slotDifficulties={slotDifficulties}
          speedPreset={config.speedPreset}
          onSelectDifficulty={handleSelectDifficulty}
          onApplyPreset={(diffs) => setSlotDifficulties(diffs)}
          onDealCards={handleDealCards}
        />
      )}

      {phase === 'pick' && (
        <PickWordsScreen
          activeTeam={activeTeam}
          cards={dealtCards}
          speedPreset={config.speedPreset}
          onChooseWord={handleChooseWord}
          onMoveCard={handleMoveCard}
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
