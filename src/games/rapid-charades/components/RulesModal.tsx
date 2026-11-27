interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card rules-modal">
        <div className="rules-header">
          <h2 id="rules-title">How to Play Rapid Charades</h2>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onClose}
            aria-label="Close rules"
          >
            ✕
          </button>
        </div>

        <ol className="rules-steps">
          <li>
            <strong>Choose your risk for each slot:</strong> Before seeing any
            words, the Actor picks{' '}
            <span className="tier-text tier-text--easy">Easy (1 pt)</span>,{' '}
            <span className="tier-text tier-text--medium">Medium (2 pts)</span>,
            or <span className="tier-text tier-text--hard">Hard (3 pts)</span>{' '}
            for Slots 1–4.
          </li>
          <li>
            <strong>Pick 1 of 2 words per card:</strong> Each card gives you two
            words of that chosen difficulty. Pick your favorite on all 4 cards
            and reorder them — <strong>Slot 1 drops first</strong>, Slot 4 drops
            last!
          </li>
          <li>
            <strong>Act fast &amp; SNATCH!</strong> All 4 cards sit in the Mimer
            Rack on staggered timers. As soon as your teammates shout the right
            word, <strong>tap the card to snatch it</strong> before it drops and
            gets swallowed!
          </li>
          <li>
            <strong>Review &amp; score:</strong> Tap any card on the Turn Review
            screen to fix close calls or disputes. Highest score after all
            rounds wins.
          </li>
        </ol>

        <div className="rules-gestures">
          <h3>Classic Charades Hand Signals</h3>
          <div className="gesture-grid">
            <span>👂 Pull ear</span>
            <span>&ldquo;Sounds like…&rdquo;</span>
            <span>✌️ Hold up fingers</span>
            <span>Number of words</span>
            <span>📖 Open hands</span>
            <span>Book / Title</span>
            <span>🎬 Crank camera</span>
            <span>Movie / Show</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn--primary btn--full"
          onClick={onClose}
        >
          Got It!
        </button>
      </div>
    </div>
  );
}
