import { computeTurnPoints } from '../engine/gameEngine';
import { DIFFICULTY_LABELS, type LiveSlot, type Team } from '../engine/types';
import { ScoreStrip } from './ScoreStrip';

interface TurnReviewScreenProps {
  activeTeam: Team;
  teams: readonly Team[];
  slots: LiveSlot[];
  isLastTurnOfMatch: boolean;
  onToggleSlot: (slotId: string) => void;
  onConfirmTurn: () => void;
}

export function TurnReviewScreen({
  activeTeam,
  teams,
  slots,
  isLastTurnOfMatch,
  onToggleSlot,
  onConfirmTurn,
}: TurnReviewScreenProps) {
  const turnPoints = computeTurnPoints(slots);
  const previewTeams = teams.map((t) =>
    t.id === activeTeam.id ? { ...t, score: t.score + turnPoints } : t,
  );

  return (
    <div className="rc-screen">
      <header className="rc-phase-head">
        <span
          className="team-pill"
          style={{ backgroundColor: activeTeam.color }}
        >
          {activeTeam.name} Turn Complete
        </span>
        <div className="review-total">+{turnPoints} Points</div>
        <p className="muted-sub">
          Tap any card below to flip Snatched ↔ Swallowed if there was a close
          call.
        </p>
      </header>

      <div className="review-list">
        {slots.map((slot) => {
          const isSnatched = slot.status === 'snatched';
          return (
            <button
              key={slot.id}
              type="button"
              className={`card-surface review-row ${
                isSnatched ? 'review-row--snatched' : 'review-row--swallowed'
              }`}
              onClick={() => onToggleSlot(slot.id)}
            >
              <span className="review-status-icon" aria-hidden="true">
                {isSnatched ? '✓' : '✕'}
              </span>
              <div className="review-word-col">
                <strong>{slot.word}</strong>
                <span>
                  {DIFFICULTY_LABELS[slot.difficulty]} · {slot.points} pt
                  {slot.points > 1 ? 's' : ''}
                  {isSnatched && typeof slot.remainingAtSnatchSec === 'number'
                    ? ` · snatched with ${slot.remainingAtSnatchSec.toFixed(1)}s left`
                    : ''}
                </span>
              </div>
              <span className="review-badge">
                {isSnatched ? `+${slot.points}` : '0'}
              </span>
            </button>
          );
        })}
      </div>

      <ScoreStrip teams={previewTeams} activeTeamId={activeTeam.id} />

      <button
        type="button"
        className="btn btn--primary btn--lg btn--full"
        onClick={onConfirmTurn}
      >
        {isLastTurnOfMatch ? 'See Final Results 🏆' : 'Confirm & Next Team →'}
      </button>
    </div>
  );
}
