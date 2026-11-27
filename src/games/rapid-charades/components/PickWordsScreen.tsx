import { unlockAudio } from '../../../lib/audio';
import {
  DIFFICULTY_LABELS,
  SPEED_SCHEDULES,
  type DealtCard,
  type SpeedPreset,
  type Team,
} from '../engine/types';

interface PickWordsScreenProps {
  activeTeam: Team;
  cards: DealtCard[];
  speedPreset: SpeedPreset;
  onChooseWord: (cardId: string, optionIndex: 0 | 1) => void;
  onMoveCard: (index: number, direction: 'up' | 'down') => void;
  onStartTimer: () => void;
}

export function PickWordsScreen({
  activeTeam,
  cards,
  speedPreset,
  onChooseWord,
  onMoveCard,
  onStartTimer,
}: PickWordsScreenProps) {
  const dropSchedule = SPEED_SCHEDULES[speedPreset].dropAtSec;
  const chosenCount = cards.filter((c) => c.chosenIndex !== null).length;
  const allPicked = chosenCount === cards.length;
  const totalPts = cards.reduce((sum, c) => sum + c.points, 0);

  return (
    <div className="rc-screen">
      <header className="rc-phase-head">
        <span
          className="team-pill"
          style={{ backgroundColor: activeTeam.color }}
        >
          {activeTeam.name} · {totalPts} pts at stake
        </span>
        <h1>Step 2: Pick 1 Word per Card</h1>
        <p className="muted-sub">
          Tap your chosen word on each card. Use ▲ ▼ to reorder drop sequence.
        </p>
      </header>

      <div className="pick-cards-list">
        {cards.map((card, idx) => (
          <div
            key={card.id}
            className={`card-surface pick-card pick-card--${card.difficulty}`}
          >
            <div className="pick-card-order">
              <button
                type="button"
                className="order-btn"
                disabled={idx === 0}
                onClick={() => onMoveCard(idx, 'up')}
                aria-label={`Move slot ${idx + 1} earlier`}
              >
                ▲
              </button>
              <div className="order-meta">
                <strong>#{idx + 1}</strong>
                <span>{dropSchedule[idx]}s</span>
              </div>
              <button
                type="button"
                className="order-btn"
                disabled={idx === cards.length - 1}
                onClick={() => onMoveCard(idx, 'down')}
                aria-label={`Move slot ${idx + 1} later`}
              >
                ▼
              </button>
            </div>

            <div className="pick-card-body">
              <div className="pick-card-badge-row">
                <span className={`diff-badge diff-badge--${card.difficulty}`}>
                  {DIFFICULTY_LABELS[card.difficulty]} · {card.points}{' '}
                  {card.points === 1 ? 'pt' : 'pts'}
                </span>
                <span className="slot-drop-hint">
                  {idx === 0 ? 'Drops first!' : idx === 3 ? 'Most time' : ''}
                </span>
              </div>

              <div className="word-choice-pair">
                {card.options.map((word, optIdx) => {
                  const isSelected = card.chosenIndex === optIdx;
                  return (
                    <button
                      key={word}
                      type="button"
                      className={`word-choice-btn ${
                        isSelected ? 'word-choice-btn--selected' : ''
                      }`}
                      onClick={() => onChooseWord(card.id, optIdx as 0 | 1)}
                    >
                      <span className="word-choice-check" aria-hidden="true">
                        {isSelected ? '✓' : '○'}
                      </span>
                      <span className="word-choice-text">{word}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rc-sticky-cta">
        <button
          type="button"
          className="btn btn--go btn--lg btn--full"
          disabled={!allPicked}
          onClick={() => {
            unlockAudio();
            onStartTimer();
          }}
        >
          {allPicked
            ? 'Wind Timer & Start! ▶'
            : `Pick all 4 words (${chosenCount}/4)`}
        </button>
      </div>
    </div>
  );
}
