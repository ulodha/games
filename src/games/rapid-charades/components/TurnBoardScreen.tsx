import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  playCountdown,
  playSnatch,
  playSwallow,
  playTick,
  playTurnEnd,
  unlockAudio,
} from '../../../lib/audio';
import { vibrate } from '../../../lib/haptics';
import { computeTurnPoints } from '../engine/gameEngine';
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_POINTS,
  SPEED_SCHEDULES,
  type DealtCard,
  type Difficulty,
  type LiveSlot,
  type SpeedPreset,
  type Team,
} from '../engine/types';

interface TurnBoardScreenProps {
  mode: 'draw' | 'countdown' | 'live';
  activeTeam: Team;
  slots: [
    DealtCard | null,
    DealtCard | null,
    DealtCard | null,
    DealtCard | null,
  ];
  speedPreset: SpeedPreset;
  initialLiveSlots: LiveSlot[];
  onDealSlot: (slotIndex: number, diff: Difficulty) => void;
  onFlipSlot: (slotIndex: number) => void;
  onMoveSlot: (fromIndex: number, toIndex: number) => void;
  onStartCountdown: () => void;
  onCountdownComplete: () => void;
  onTurnFinished: (finalSlots: LiveSlot[]) => void;
  onEndMatch: () => void;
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
const COUNTDOWN_NUMS = ['3', '2', '1'] as const;
const COUNTDOWN_STEP_MS = 680;
const GO_BURST_MS = 680;

const GO_SPARKS = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx / 12) * Math.PI * 2;
  const dist = idx % 2 === 0 ? 152 : 112;
  return {
    id: idx,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
    size: idx % 2 === 0 ? 16 : 11,
    delay: `${(idx % 3) * 28}ms`,
  };
});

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

function GoStarburstSvg() {
  return (
    <svg
      className="go-burst-rays"
      viewBox="0 0 320 320"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="goBurstGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#dcfce7" />
          <stop offset="45%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#16a34a" />
        </radialGradient>
      </defs>
      <polygon
        fill="url(#goBurstGrad)"
        stroke="#14532d"
        strokeWidth="6"
        strokeLinejoin="round"
        points="160,12 184,78 242,36 226,104 298,96 250,148 312,184 246,198 282,258 214,236 210,308 160,256 110,308 106,236 38,258 74,198 8,184 70,148 22,96 94,104 78,36 136,78"
      />
    </svg>
  );
}

export function TurnBoardScreen({
  mode,
  activeTeam,
  slots,
  speedPreset,
  initialLiveSlots,
  onDealSlot,
  onFlipSlot,
  onMoveSlot,
  onStartCountdown,
  onCountdownComplete,
  onTurnFinished,
  onEndMatch,
}: TurnBoardScreenProps) {
  const dropSchedule = SPEED_SCHEDULES[speedPreset].dropAtSec;
  const filledCount = slots.filter((c): c is DealtCard => c !== null).length;
  const allFilled = filledCount === slots.length;

  // Build / Deck-stacking state
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const seenCardIdsRef = useRef<Set<string>>(new Set());
  const [dealingIds, setDealingIds] = useState<Set<string>>(() => new Set());
  const [flippingIds, setFlippingIds] = useState<Set<string>>(() => new Set());
  const [drag, setDrag] = useState<DragState | null>(null);

  // Countdown & GO! burst state
  const [countdownStep, setCountdownStep] = useState(0);
  const [goBurstVisible, setGoBurstVisible] = useState(false);
  const goBurstTimerRef = useRef<number | null>(null);

  // Live rack state
  const [liveSlots, setLiveSlots] = useState<LiveSlot[]>(initialLiveSlots);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);

  const initialLiveSlotsRef = useRef<LiveSlot[]>(initialLiveSlots);
  initialLiveSlotsRef.current = initialLiveSlots;

  const onCountdownCompleteRef = useRef(onCountdownComplete);
  onCountdownCompleteRef.current = onCountdownComplete;

  const onTurnFinishedRef = useRef(onTurnFinished);
  onTurnFinishedRef.current = onTurnFinished;

  const slotsRef = useRef<LiveSlot[]>(initialLiveSlots);
  const elapsedRef = useRef(0);
  const pausedRef = useRef(false);
  const startTimeRef = useRef<number>(0);
  const pausedDurationRef = useRef(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const lastWholeTickRef = useRef(-1);
  const finishedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (goBurstTimerRef.current !== null) {
        window.clearTimeout(goBurstTimerRef.current);
      }
    };
  }, []);

  // Track newly dealt cards for entrance deal-flip animation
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

  // 3 - 2 - 1 countdown sequence -> GO! explosion + live mode
  useEffect(() => {
    if (mode !== 'countdown') return;

    setDrag(null);
    setCountdownStep(0);
    setGoBurstVisible(false);

    let cancelled = false;
    let timerId = 0;

    const runStep = (step: number) => {
      if (cancelled) return;
      setCountdownStep(step);
      playCountdown(false);
      vibrate(20);

      timerId = window.setTimeout(() => {
        if (cancelled) return;
        if (step < COUNTDOWN_NUMS.length - 1) {
          runStep(step + 1);
        } else {
          playCountdown(true);
          vibrate([40, 30, 60]);
          setGoBurstVisible(true);
          if (goBurstTimerRef.current !== null) {
            window.clearTimeout(goBurstTimerRef.current);
          }
          goBurstTimerRef.current = window.setTimeout(() => {
            setGoBurstVisible(false);
            goBurstTimerRef.current = null;
          }, GO_BURST_MS);
          onCountdownCompleteRef.current();
        }
      }, COUNTDOWN_STEP_MS);
    };

    runStep(0);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [mode]);

  // Pause duration tracking while live
  useEffect(() => {
    if (mode !== 'live') return;
    pausedRef.current = paused;
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused, mode]);

  // Live Mimer Rack RAF loop
  useEffect(() => {
    if (mode !== 'live' || initialLiveSlotsRef.current.length === 0) return;

    const startingSlots = initialLiveSlotsRef.current;
    slotsRef.current = startingSlots;
    setLiveSlots(startingSlots);
    elapsedRef.current = 0;
    setElapsedSec(0);
    pausedRef.current = false;
    setPaused(false);
    startTimeRef.current = performance.now();
    pausedDurationRef.current = 0;
    pauseStartedAtRef.current = null;
    lastWholeTickRef.current = -1;
    finishedRef.current = false;

    let rafId = 0;
    let finishTimer = 0;

    const tick = () => {
      if (finishedRef.current) return;

      if (!pausedRef.current) {
        const nowMs = performance.now();
        const currentElapsed = Math.max(
          0,
          (nowMs - startTimeRef.current - pausedDurationRef.current) / 1000,
        );
        elapsedRef.current = currentElapsed;
        setElapsedSec(currentElapsed);

        let swallowedAny = false;
        const nextSlots = slotsRef.current.map((slot) => {
          if (slot.status === 'active' && currentElapsed >= slot.dropAtSec) {
            swallowedAny = true;
            return { ...slot, status: 'swallowed' as const };
          }
          return slot;
        });

        if (swallowedAny) {
          slotsRef.current = nextSlots;
          setLiveSlots(nextSlots);
          playSwallow();
          vibrate([60, 40, 60]);
        }

        const activeSlots = slotsRef.current.filter(
          (s) => s.status === 'active',
        );

        if (activeSlots.length === 0) {
          finishedRef.current = true;
          const allSnatched = slotsRef.current.every(
            (s) => s.status === 'snatched',
          );
          playTurnEnd(allSnatched);
          finishTimer = window.setTimeout(() => {
            onTurnFinishedRef.current(slotsRef.current);
          }, 700);
          return;
        }

        const nextDropRemain = Math.min(
          ...activeSlots.map((s) => s.dropAtSec - currentElapsed),
        );
        const wholeSec = Math.floor(currentElapsed);
        if (wholeSec !== lastWholeTickRef.current && nextDropRemain > 0) {
          lastWholeTickRef.current = wholeSec;
          if (nextDropRemain <= 3.1) {
            playTick(true);
            vibrate(18);
          } else {
            playTick(false);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (finishTimer) window.clearTimeout(finishTimer);
    };
  }, [mode]);

  const triggerFlip = (slotIndex: number, cardId: string) => {
    if (mode !== 'draw') return;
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
    if (mode !== 'draw') return;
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
    if (mode !== 'draw' || !drag || drag.pointerId !== e.pointerId) return;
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
    if (mode !== 'draw' || !drag || drag.pointerId !== e.pointerId) return;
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

  const handleSnatch = (slotId: string) => {
    if (
      mode !== 'live' ||
      pausedRef.current ||
      finishedRef.current ||
      elapsedRef.current < 0.16
    ) {
      return;
    }
    const nowElapsed = elapsedRef.current;

    let didSnatch = false;
    const updated = slotsRef.current.map((slot) => {
      if (slot.id !== slotId || slot.status !== 'active') return slot;
      didSnatch = true;
      return {
        ...slot,
        status: 'snatched' as const,
        snatchedAtSec: Number(nowElapsed.toFixed(2)),
        remainingAtSnatchSec: Number(
          Math.max(0, slot.dropAtSec - nowElapsed).toFixed(2),
        ),
      };
    });

    if (!didSnatch) return;
    slotsRef.current = updated;
    setLiveSlots(updated);
    playSnatch();
    vibrate(35);
  };

  const handleEndEarly = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const finalized = slotsRef.current.map((slot) =>
      slot.status === 'active'
        ? { ...slot, status: 'swallowed' as const }
        : slot,
    );
    slotsRef.current = finalized;
    setLiveSlots(finalized);
    onTurnFinishedRef.current(finalized);
  };

  const isLive = mode === 'live';
  const isCountdown = mode === 'countdown';
  const displayLiveSlots =
    liveSlots.length > 0 ? liveSlots : initialLiveSlots;
  const pointsSoFar = computeTurnPoints(displayLiveSlots);
  const nextActiveId = displayLiveSlots.find((s) => s.status === 'active')?.id;
  const countdownNum = COUNTDOWN_NUMS[countdownStep] ?? '3';

  const headerTitle = isLive
    ? 'Act It Out!'
    : isCountdown
      ? 'Get Ready!'
      : 'Stack Your Deck!';

  return (
    <div className="rc-screen rc-screen--board">
      <header className="board-header">
        <h1>{headerTitle}</h1>
        <div className="board-header-right">
          <span
            className="team-pill"
            style={{ backgroundColor: activeTeam.color }}
          >
            {activeTeam.name}
          </span>
          {mode === 'draw' && (
            <button
              type="button"
              className="btn btn--ghost btn--sm board-end-btn"
              onClick={onEndMatch}
            >
              End
            </button>
          )}
        </div>
      </header>

      <main
        className={`board-rack ${isLive ? 'board-rack--live' : ''}`}
        aria-label={isLive ? 'Mimer Timer Rack' : 'Deck Builder Rack'}
      >
        {!isLive
          ? slots.map((card, idx) => {
              const dropLabel =
                idx === 0
                  ? 'Drops 1st'
                  : idx === 3
                    ? 'Drops last'
                    : `Drops #${idx + 1}`;

              const isDropTarget = Boolean(
                mode === 'draw' &&
                  drag?.active &&
                  drag.hoverIndex === idx &&
                  drag.fromIndex !== idx,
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
                            disabled={isCountdown}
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
              const isDraggingThis = Boolean(
                mode === 'draw' && drag?.active && drag.fromIndex === idx,
              );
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
                    disabled={isCountdown}
                    className={[
                      'flip-card-btn',
                      isDraggingThis ? 'flip-card-btn--dragging' : '',
                      isCountdown ? 'flip-card-btn--locked' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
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
                      if (
                        mode === 'draw' &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault();
                        triggerFlip(idx, card.id);
                      }
                    }}
                  >
                    <div
                      className={
                        isDealing
                          ? 'flip-card-reveal'
                          : 'flip-card-reveal-shell'
                      }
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
            })
          : displayLiveSlots.map((slot, idx) => {
              const isActive = slot.status === 'active';
              const isSnatched = slot.status === 'snatched';
              const remaining = Math.max(0, slot.dropAtSec - elapsedSec);
              const ratio =
                slot.dropAtSec > 0
                  ? Math.max(0, Math.min(1, remaining / slot.dropAtSec))
                  : 0;
              const isUrgent = isActive && remaining <= 3.5;
              const isNext = isActive && slot.id === nextActiveId;

              const statusText = isActive
                ? `${remaining.toFixed(1)}s`
                : isSnatched
                  ? '✓ SNATCHED'
                  : '✕ SWALLOWED';

              const cueText = isActive
                ? 'TAP TO SNATCH'
                : isSnatched
                  ? `✓ SNATCHED · +${slot.points} PT${slot.points > 1 ? 'S' : ''}`
                  : '✕ TIME UP · 0 PTS';

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={!isActive}
                  className={[
                    'rack-slot',
                    'rack-slot--morph-in',
                    `rack-slot--${slot.status}`,
                    `rack-slot--${slot.difficulty}`,
                    isNext ? 'rack-slot--next' : '',
                    isUrgent ? 'rack-slot--urgent' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleSnatch(slot.id)}
                >
                  {isActive && (
                    <div
                      className="rack-progress-fill"
                      style={{ transform: `scaleX(${ratio})` }}
                      aria-hidden="true"
                    />
                  )}
                  <div className="rack-card-content">
                    <div className="rack-card-meta">
                      <span
                        className={`diff-badge diff-badge--${slot.difficulty}`}
                      >
                        #{idx + 1} · {DIFFICULTY_LABELS[slot.difficulty]} ·{' '}
                        {slot.points}pt{slot.points > 1 ? 's' : ''}
                      </span>
                      <span
                        className={`rack-timer-num ${
                          isUrgent ? 'rack-timer-num--urgent' : ''
                        }`}
                      >
                        {statusText}
                      </span>
                    </div>

                    <div className="rack-word">{slot.word}</div>

                    <div className="rack-snatch-cue">{cueText}</div>
                  </div>
                </button>
              );
            })}
      </main>

      <footer className="board-footer">
        {mode === 'draw' && (
          <button
            type="button"
            className="btn btn--go-lit btn--lg btn--full"
            disabled={!allFilled}
            onClick={() => {
              window.scrollTo({ top: 0 });
              unlockAudio();
              onStartCountdown();
            }}
          >
            {allFilled ? 'START' : `Fill all 4 slots (${filledCount}/4)`}
          </button>
        )}

        {isCountdown && (
          <div className="board-countdown-pill" aria-live="polite">
            Starting in {countdownNum}...
          </div>
        )}

        {isLive && (
          <div className="live-footer-dock">
            <span className="live-pts">+{pointsSoFar} pts</span>

            <div className="live-pips" aria-label="Slot statuses">
              {displayLiveSlots.map((s) => (
                <span
                  key={s.id}
                  className={`live-pip live-pip--${s.status}`}
                  title={`${s.word}: ${s.status}`}
                />
              ))}
            </div>

            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setPaused(true)}
              aria-label="Pause turn"
            >
              ⏸
            </button>
          </div>
        )}
      </footer>

      {isCountdown && (
        <div
          className="countdown-overlay"
          role="status"
          aria-live="assertive"
          aria-label={`Starting in ${countdownNum}`}
        >
          <div key={countdownNum} className="countdown-zoom-num">
            {countdownNum}
          </div>
        </div>
      )}

      {goBurstVisible && (
        <div className="go-burst-overlay" aria-hidden="true">
          <div className="go-burst-ring" />
          <GoStarburstSvg />
          {GO_SPARKS.map((spark) => (
            <span
              key={spark.id}
              className="go-burst-spark"
              style={
                {
                  '--tx': spark.tx,
                  '--ty': spark.ty,
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  animationDelay: spark.delay,
                } as CSSProperties
              }
            />
          ))}
          <div className="go-burst-text">GO!</div>
        </div>
      )}

      {isLive && paused && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card pause-modal">
            <h2>Game Paused</h2>
            <p className="muted-sub">
              Cards are hidden so nobody can peek while the timer is stopped.
            </p>
            <div className="pause-actions">
              <button
                type="button"
                className="btn btn--go btn--lg btn--full"
                onClick={() => setPaused(false)}
              >
                Resume Timer ▶
              </button>
              <button
                type="button"
                className="btn btn--danger btn--full"
                onClick={handleEndEarly}
              >
                End Turn Early
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
