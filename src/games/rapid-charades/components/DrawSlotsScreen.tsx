import {
  DIFFICULTY_LABELS,
  DIFFICULTY_POINTS,
  SPEED_SCHEDULES,
  type Difficulty,
  type SpeedPreset,
  type Team,
} from '../engine/types';

interface DrawSlotsScreenProps {
  activeTeam: Team;
  slotDifficulties: [Difficulty | null, Difficulty | null, Difficulty | null, Difficulty | null];
  speedPreset: SpeedPreset;
  onSelectDifficulty: (slotIndex: number, diff: Difficulty) => void;
  onDealCards: () => void;
}

const TIERS: Difficulty[] = ['easy', 'medium', 'hard'];

export function DrawSlotsScreen({
  activeTeam,
  slotDifficulties,
  speedPreset,
  onSelectDifficulty,
  onDealCards,
}: DrawSlotsScreenProps) {
  const dropSchedule = SPEED_SCHEDULES[speedPreset].dropAtSec;
  const allChosen = slotDifficulties.every((d): d is Difficulty => d !== null);
  const potentialPts = slotDifficulties.reduce(
    (sum, d) => (d ? sum + DIFFICULTY_POINTS[d] : sum),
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
        {slotDifficulties.map((chosen, idx) => (
          <div key={idx} className="card-surface slot-draw-row">
            <div className="slot-draw-label">
              <strong>Slot {idx + 1}</strong>
              <span>
                {idx === 0 ? 'Drops 1st' : idx === 3 ? 'Drops last' : `Drops #${idx + 1}`} ·{' '}
                {dropSchedule[idx]}s
              </span>
            </div>

            <div className="tier-picker" role="group" aria-label={`Slot ${idx + 1} difficulty`}>
              {TIERS.map((tier) => {
                const selected = chosen === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    className={`tier-btn tier-btn--${tier} ${
                      selected ? 'tier-btn--selected' : ''
                    }`}
                    onClick={() => onSelectDifficulty(idx, tier)}
                  >
                    <span>{DIFFICULTY_LABELS[tier]}</span>
                    <small>{DIFFICULTY_POINTS[tier]}pt</small>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="rc-sticky-cta">
        <div className="potential-bar">
          <span>Max Possible Score</span>
          <strong>{potentialPts} pts</strong>
        </div>
        <button
          type="button"
          className="btn btn--primary btn--lg btn--full"
          disabled={!allChosen}
          onClick={onDealCards}
        >
          {allChosen ? 'Deal 4 Cards →' : 'Choose all 4 slots to deal'}
        </button>
      </div>
    </div>
  );
}
