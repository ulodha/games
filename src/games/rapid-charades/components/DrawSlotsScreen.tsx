import { unlockAudio } from '../../../lib/audio';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_POINTS,
  SPEED_SCHEDULES,
  type DealtCard,
  type Difficulty,
  type SpeedPreset,
  type Team,
} from '../engine/types';

interface DrawSlotsScreenProps {
  activeTeam: Team;
  slots: [DealtCard | null, DealtCard | null, DealtCard | null, DealtCard | null];
  speedPreset: SpeedPreset;
  onDealSlot: (slotIndex: number, diff: Difficulty) => void;
  onFlipSlot: (slotIndex: number) => void;
  onStartTimer: () => void;
}

const TIERS: Difficulty[] = ['easy', 'medium', 'hard'];

function FlipIcon() {
  return (
    <svg
      className="flip-sign-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

export function DrawSlotsScreen({
  activeTeam,
  slots,
  speedPreset,
  onDealSlot,
  onFlipSlot,
  onStartTimer,
}: DrawSlotsScreenProps) {
  const dropSchedule = SPEED_SCHEDULES[speedPreset].dropAtSec;
  const filledCount = slots.filter((c): c is DealtCard => c !== null).length;
  const allFilled = filledCount === slots.length;
  const potentialPts = slots.reduce(
    (sum, card) => (card ? sum + card.points : sum),
    0,
  );

  return (
    <div className="rc-screen">
      <header className="rc-phase-head">
        <span
          className="team-pill"
          style={{ backgroundColor: activeTeam.color }}
        >
          {activeTeam.name}
        </span>
        <h1>Stack Your Deck!</h1>
      </header>

      <div className="slot-draw-list">
        {slots.map((card, idx) => {
          const dropLabel =
            idx === 0
              ? 'Drops 1st'
              : idx === 3
                ? 'Drops last'
                : `Drops #${idx + 1}`;

          if (!card) {
            return (
              <div
                key={`empty-${idx}`}
                className="recessed-slot"
                aria-label={`Empty Slot ${idx + 1}`}
              >
                <div className="recessed-slot-inner">
                  <div className="slot-draw-label">
                    <strong>Slot {idx + 1}</strong>
                    <span>
                      {dropLabel} · {dropSchedule[idx]}s
                    </span>
                  </div>

                  <div
                    className="tier-picker"
                    role="group"
                    aria-label={`Choose difficulty for Slot ${idx + 1}`}
                  >
                    {TIERS.map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        className={`tier-btn tier-btn--${tier}`}
                        onClick={() => onDealSlot(idx, tier)}
                      >
                        <span>{DIFFICULTY_LABELS[tier]}</span>
                        <small>
                          {DIFFICULTY_POINTS[tier]} pt
                          {DIFFICULTY_POINTS[tier] > 1 ? 's' : ''}
                        </small>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          }

          const isFlipped = card.chosenIndex === 1;
          const activeWord = card.options[isFlipped ? 1 : 0];

          return (
            <div key={card.id} className="recessed-slot recessed-slot--filled">
              <button
                type="button"
                className="flip-card-btn"
                aria-label={`Slot ${idx + 1}, ${DIFFICULTY_LABELS[card.difficulty]}, showing ${activeWord}. Tap to flip to the other word.`}
                onClick={() => onFlipSlot(idx)}
              >
                <div className="flip-card-reveal">
                  <div
                    className={`flip-card-inner ${
                      isFlipped ? 'flip-card-inner--flipped' : ''
                    }`}
                  >
                    <div
                      className={`flip-card-face flip-card-face--front flip-card-face--${card.difficulty}`}
                    >
                      <div className="flip-card-top">
                        <span className="flip-sign">
                          <FlipIcon />
                          <span>Flip · 1/2</span>
                        </span>
                        <span className="flip-tier-tag">
                          Slot {idx + 1} · {DIFFICULTY_LABELS[card.difficulty]} ·{' '}
                          {card.points}pt{card.points > 1 ? 's' : ''} ·{' '}
                          {dropSchedule[idx]}s
                        </span>
                      </div>
                      <div className="flip-card-word">{card.options[0]}</div>
                    </div>

                    <div
                      className={`flip-card-face flip-card-face--back flip-card-face--${card.difficulty}`}
                    >
                      <div className="flip-card-top">
                        <span className="flip-sign">
                          <FlipIcon />
                          <span>Flip · 2/2</span>
                        </span>
                        <span className="flip-tier-tag">
                          Slot {idx + 1} · {DIFFICULTY_LABELS[card.difficulty]} ·{' '}
                          {card.points}pt{card.points > 1 ? 's' : ''} ·{' '}
                          {dropSchedule[idx]}s
                        </span>
                      </div>
                      <div className="flip-card-word">{card.options[1]}</div>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      <div className="rc-sticky-cta">
        <div className="potential-bar">
          <span>Max Possible Score</span>
          <strong>{potentialPts} pts</strong>
        </div>
        <button
          type="button"
          className="btn btn--go btn--lg btn--full"
          disabled={!allFilled}
          onClick={() => {
            unlockAudio();
            onStartTimer();
          }}
        >
          {allFilled
            ? 'Wind Timer & Start! ▶'
            : `Fill all 4 slots (${filledCount}/4)`}
        </button>
      </div>
    </div>
  );
}
