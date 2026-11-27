import { unlockAudio } from '../../../lib/audio';
import type { Team } from '../engine/types';
import { ScoreStrip } from './ScoreStrip';

interface HandoffScreenProps {
  roundNumber: number;
  totalRounds: number;
  turnInMatch: number;
  totalTurns: number;
  teams: readonly Team[];
  activeTeam: Team;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onExitGame: () => void;
  onReadyToDraw: () => void;
}

export function HandoffScreen({
  roundNumber,
  totalRounds,
  turnInMatch,
  totalTurns,
  teams,
  activeTeam,
  soundEnabled,
  onToggleSound,
  onOpenRules,
  onExitGame,
  onReadyToDraw,
}: HandoffScreenProps) {
  return (
    <div className="rc-screen">
      <header className="rc-topbar">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onExitGame}
        >
          ← Exit
        </button>
        <div className="rc-turn-badge">
          Round {roundNumber}/{totalRounds} • Turn {turnInMatch}/{totalTurns}
        </div>
        <div className="rc-topbar-icons">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onOpenRules}
            aria-label="Rules"
          >
            ?
          </button>
        </div>
      </header>

      <ScoreStrip teams={teams} activeTeamId={activeTeam.id} />

      <main className="card-surface handoff-card">
        <div
          className="handoff-team-banner"
          style={{ backgroundColor: activeTeam.color }}
        >
          {activeTeam.name}&apos;s Turn
        </div>

        <div className="handoff-icon" aria-hidden="true">
          🎭
        </div>

        <h2 className="handoff-title">Pass the phone to the Actor</h2>
        <p className="handoff-note">
          Make sure teammates can&apos;t see the screen! Next, you&apos;ll pick{' '}
          <strong>Easy (1 pt)</strong>, <strong>Medium (2 pts)</strong>, or{' '}
          <strong>Hard (3 pts)</strong> for each of your 4 slots.
        </p>

        <button
          type="button"
          className="btn btn--primary btn--lg btn--full"
          onClick={() => {
            unlockAudio();
            onReadyToDraw();
          }}
        >
          I&apos;m the Actor — Draw 4 Slots →
        </button>
      </main>
    </div>
  );
}
