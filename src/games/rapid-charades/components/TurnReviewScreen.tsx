import { computeTurnPoints } from '../engine/gameEngine';
import { DIFFICULTY_LABELS, type LiveSlot, type Team } from '../engine/types';
import { ScoreStrip } from './ScoreStrip';

interface TurnReviewScreenProps {
  activeTeam: Team;
  teams: readonly Team[];
  slots: LiveSlot[];
  isEndless: boolean;
  isLastTurnOfMatch: boolean;
  onToggleSlot: (slotId: string) => void;
  onConfirmTurn: () => void;
  onFinishMatch: () => void;
}

function SnatchedCheckIcon() {
  return (
    <svg
      className="review-status-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 13l4.5 4.5L19 7" />
    </svg>
  );
}

function DroppedCrossIcon() {
  return (
    <svg
      className="review-status-svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function TurnReviewScreen({
  activeTeam,
  teams,
  slots,
  isEndless,
  isLastTurnOfMatch,
  onToggleSlot,
  onConfirmTurn,
  onFinishMatch,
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
              className={`card-surface review-row review-row--${slot.difficulty} ${
                isSnatched ? 'review-row--snatched' : 'review-row--swallowed'
              }`}
              onClick={() => onToggleSlot(slot.id)}
            >
              <span
                className={`review-status-icon ${
                  isSnatched
                    ? 'review-status-icon--snatched'
                    : 'review-status-icon--swallowed'
                }`}
                aria-hidden="true"
              >
                {isSnatched ? <SnatchedCheckIcon /> : <DroppedCrossIcon />}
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

      <div className="review-actions">
        <button
          type="button"
          className="btn btn--primary btn--lg btn--full"
          onClick={onConfirmTurn}
        >
          {isLastTurnOfMatch ? 'See Final Results 🏆' : 'Confirm & Next Team →'}
        </button>
        {isEndless && (
          <button
            type="button"
            className="btn btn--ghost btn--full"
            onClick={onFinishMatch}
          >
            Finish Game 🏆
          </button>
        )}
      </div>
    </div>
  );
}
