import { useLayoutEffect, useRef, useState } from 'react';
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
  onMoveSlot: (fromIndex: number, toIndex: number) => void;
  onStartTimer: () => void;
}

interface DragState {
  pointerId: number;
  fromIndex: number;
  startX: number;
  startY: number;
  offsetY: number;
  hoverIndex: number;
  active: boolean;
}

const TIERS: Difficulty[] = ['easy', 'medium', 'hard'];
const DRAG_THRESHOLD_PX = 10;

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

function DragGripIcon() {
  return (
    <svg
      className="drag-grip"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="5" cy="3.5" r="1.4" />
      <circle cx="11" cy="3.5" r="1.4" />
      <circle cx="5" cy="8" r="1.4" />
      <circle cx="11" cy="8" r="1.4" />
      <circle cx="5" cy="12.5" r="1.4" />
      <circle cx="11" cy="12.5" r="1.4" />
    </svg>
  );
}

export function DrawSlotsScreen({
  activeTeam,
  slots,
  speedPreset,
  onDealSlot,
  onFlipSlot,
  onMoveSlot,
  onStartTimer,
}: DrawSlotsScreenProps) {
  const dropSchedule = SPEED_SCHEDULES[speedPreset].dropAtSec;
  const filledCount = slots.filter((c): c is DealtCard => c !== null).length;
  const allFilled = filledCount === slots.length;

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const seenCardIdsRef = useRef<Set<string>>(new Set());
  const [dealingIds, setDealingIds] = useState<Set<string>>(() => new Set());
  const [flippingIds, setFlippingIds] = useState<Set<string>>(() => new Set());
  const [drag, setDrag] = useState<DragState | null>(null);

  useLayoutEffect(() => {
    const newlyDealt: string[] = [];
    for (const card of slots) {
      if (card && !seenCardIdsRef.current.has(card.id)) {
        seenCardIdsRef.current.add(card.id);
        newlyDealt.push(card.id);
      }
    }
    if (newlyDealt.length > 0) {
      setDealingIds((prev) => {
        const next = new Set(prev);
        for (const id of newlyDealt) next.add(id);
        return next;
      });
    }
  }, [slots]);

  const triggerFlip = (slotIndex: number, cardId: string) => {
    setFlippingIds((prev) => {
      const next = new Set(prev);
      next.add(cardId);
      return next;
    });
    onFlipSlot(slotIndex);
  };

  const clearTransientAnimations = () => {
    setDealingIds((prev) => (prev.size > 0 ? new Set() : prev));
    setFlippingIds((prev) => (prev.size > 0 ? new Set() : prev));
  };

  const findSlotIndexAtY = (clientY: number, fallback: number): number => {
    for (let i = 0; i < slotRefs.current.length; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) {
        return i;
      }
    }
    const first = slotRefs.current[0]?.getBoundingClientRect();
    const last =
      slotRefs.current[slotRefs.current.length - 1]?.getBoundingClientRect();
    if (first && clientY < first.top) return 0;
    if (last && clientY > last.bottom) return slotRefs.current.length - 1;
    return fallback;
  };

  const handlePointerDown = (
    idx: number,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
    setDrag({
      pointerId: e.pointerId,
      fromIndex: idx,
      startX: e.clientX,
      startY: e.clientY,
      offsetY: 0,
      hoverIndex: idx,
      active: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const isNowActive = drag.active || Math.hypot(dx, dy) > DRAG_THRESHOLD_PX;
    if (!isNowActive) return;

    if (!drag.active) {
      clearTransientAnimations();
    }

    const nextHover = findSlotIndexAtY(e.clientY, drag.hoverIndex);
    setDrag((prev) =>
      prev
        ? {
            ...prev,
            active: true,
            offsetY: dy,
            hoverIndex: nextHover,
          }
        : null,
    );
  };

  const handlePointerUp = (
    cardId: string,
    e: React.PointerEvent<HTMLButtonElement>,
  ) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release errors
    }

    const { active, fromIndex, hoverIndex } = drag;
    setDrag(null);

    if (active) {
      clearTransientAnimations();
      if (hoverIndex !== fromIndex) {
        onMoveSlot(fromIndex, hoverIndex);
      }
    } else {
      triggerFlip(fromIndex, cardId);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (drag && drag.pointerId === e.pointerId) {
      setDrag(null);
    }
  };

  return (
    <div className="rc-screen">
      <header className="rc-phase-head rc-phase-head--row">
        <h1>Stack Your Deck!</h1>
        <span
          className="team-pill"
          style={{ backgroundColor: activeTeam.color }}
        >
          {activeTeam.name}
        </span>
      </header>

      <div className="slot-draw-list">
        {slots.map((card, idx) => {
          const dropLabel =
            idx === 0
              ? 'Drops 1st'
              : idx === 3
                ? 'Drops last'
                : `Drops #${idx + 1}`;

          const isDropTarget = Boolean(
            drag?.active && drag.hoverIndex === idx && drag.fromIndex !== idx,
          );

          if (!card) {
            return (
              <div
                key={`slot-${idx}`}
                ref={(el) => {
                  slotRefs.current[idx] = el;
                }}
                className={`recessed-slot ${
                  isDropTarget ? 'recessed-slot--drop-target' : ''
                }`}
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
          const tierTag = `${DIFFICULTY_LABELS[card.difficulty]} · ${card.points}pt${
            card.points > 1 ? 's' : ''
          } · ${dropSchedule[idx]}s`;
          const isDraggingThis = Boolean(drag?.active && drag.fromIndex === idx);
          const isDealing = dealingIds.has(card.id);
          const isFlipping = flippingIds.has(card.id);

          return (
            <div
              key={`slot-${idx}`}
              ref={(el) => {
                slotRefs.current[idx] = el;
              }}
              className={`recessed-slot recessed-slot--filled ${
                isDropTarget ? 'recessed-slot--drop-target' : ''
              }`}
            >
              <button
                type="button"
                className={`flip-card-btn ${
                  isDraggingThis ? 'flip-card-btn--dragging' : ''
                }`}
                style={
                  isDraggingThis
                    ? {
                        transform: `translate3d(0, ${drag!.offsetY}px, 0) scale(1.03)`,
                      }
                    : undefined
                }
                aria-label={`${DIFFICULTY_LABELS[card.difficulty]} card showing ${activeWord}. Tap to flip or drag to reorder.`}
                onPointerDown={(e) => handlePointerDown(idx, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => handlePointerUp(card.id, e)}
                onPointerCancel={handlePointerCancel}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerFlip(idx, card.id);
                  }
                }}
              >
                <div
                  className={isDealing ? 'flip-card-reveal' : undefined}
                  onAnimationEnd={(e) => {
                    if (e.animationName === 'dealFlipIn') {
                      setDealingIds((prev) => {
                        if (!prev.has(card.id)) return prev;
                        const next = new Set(prev);
                        next.delete(card.id);
                        return next;
                      });
                    }
                  }}
                >
                  <div
                    className={[
                      'flip-card-inner',
                      isFlipped ? 'flip-card-inner--flipped' : '',
                      isFlipping ? 'flip-card-inner--animating' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onTransitionEnd={(e) => {
                      if (e.propertyName === 'transform') {
                        setFlippingIds((prev) => {
                          if (!prev.has(card.id)) return prev;
                          const next = new Set(prev);
                          next.delete(card.id);
                          return next;
                        });
                      }
                    }}
                  >
                    <div
                      className={`flip-card-face flip-card-face--front flip-card-face--${card.difficulty}`}
                    >
                      <div className="flip-card-top">
                        <span className="flip-sign">
                          <FlipIcon />
                          <span>Flip</span>
                        </span>
                        <span className="flip-card-top-right">
                          <span className="flip-tier-tag">{tierTag}</span>
                          <DragGripIcon />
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
                          <span>Flip</span>
                        </span>
                        <span className="flip-card-top-right">
                          <span className="flip-tier-tag">{tierTag}</span>
                          <DragGripIcon />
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
        <button
          type="button"
          className="btn btn--go-lit btn--lg btn--full"
          disabled={!allFilled}
          onClick={() => {
            unlockAudio();
            onStartTimer();
          }}
        >
          {allFilled ? 'Go' : `Fill all 4 slots (${filledCount}/4)`}
        </button>
      </div>
    </div>
  );
}
