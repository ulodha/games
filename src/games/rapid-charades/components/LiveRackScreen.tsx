import { useEffect, useRef, useState } from 'react';
import {
  playSnatch,
  playSwallow,
  playTick,
  playTurnEnd,
} from '../../../lib/audio';
import { vibrate } from '../../../lib/haptics';
import { computeTurnPoints } from '../engine/gameEngine';
import {
  DIFFICULTY_LABELS,
  type LiveSlot,
  type Team,
} from '../engine/types';

interface LiveRackScreenProps {
  activeTeam: Team;
  initialSlots: LiveSlot[];
  onTurnFinished: (finalSlots: LiveSlot[]) => void;
}

export function LiveRackScreen({
  activeTeam,
  initialSlots,
  onTurnFinished,
}: LiveRackScreenProps) {
  const [slots, setSlots] = useState<LiveSlot[]>(initialSlots);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);

  const slotsRef = useRef<LiveSlot[]>(initialSlots);
  const elapsedRef = useRef(0);
  const pausedRef = useRef(false);
  const startTimeRef = useRef<number>(performance.now());
  const pausedDurationRef = useRef(0);
  const pauseStartedAtRef = useRef<number | null>(null);
  const lastWholeTickRef = useRef(-1);
  const finishedRef = useRef(false);

  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      pauseStartedAtRef.current = performance.now();
    } else if (pauseStartedAtRef.current !== null) {
      pausedDurationRef.current += performance.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
    }
  }, [paused]);

  useEffect(() => {
    let rafId = 0;
    let finishTimer = 0;

    const tick = (now: number) => {
      if (finishedRef.current) return;

      if (!pausedRef.current) {
        const currentElapsed =
          (now - startTimeRef.current - pausedDurationRef.current) / 1000;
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
          setSlots(nextSlots);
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
            onTurnFinished(slotsRef.current);
          }, 700);
          return;
        }

        // Urgent tick sound in final 3 seconds before next card drops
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
  }, [onTurnFinished]);

  const handleSnatch = (slotId: string) => {
    if (pausedRef.current || finishedRef.current) return;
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
    setSlots(updated);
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
    setSlots(finalized);
    onTurnFinished(finalized);
  };

  const pointsSoFar = computeTurnPoints(slots);
  const nextActiveId = slots.find((s) => s.status === 'active')?.id;

  return (
    <div className="rc-screen rc-screen--live">
      <header className="live-topbar">
        <div
          className="team-pill"
          style={{ backgroundColor: activeTeam.color }}
        >
          {activeTeam.name}
        </div>

        <div className="live-pips" aria-label="Slot statuses">
          {slots.map((s) => (
            <span
              key={s.id}
              className={`live-pip live-pip--${s.status}`}
              title={`${s.word}: ${s.status}`}
            />
          ))}
        </div>

        <div className="live-score-and-pause">
          <span className="live-pts">+{pointsSoFar} pts</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setPaused(true)}
            aria-label="Pause turn"
          >
            ⏸
          </button>
        </div>
      </header>

      <main className="mimer-rack" aria-label="Mimer Timer Rack">
        {slots.map((slot, idx) => {
          const isActive = slot.status === 'active';
          const isSnatched = slot.status === 'snatched';
          const remaining = Math.max(0, slot.dropAtSec - elapsedSec);
          const pct = Math.max(
            0,
            Math.min(100, (remaining / slot.dropAtSec) * 100),
          );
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
                `rack-slot--${slot.status}`,
                isActive ? `rack-slot--${slot.difficulty}` : '',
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
                  style={{ width: `${pct}%` }}
                  aria-hidden="true"
                />
              )}
              <div className="rack-card-content">
                <div className="rack-card-meta">
                  <span className={`diff-badge diff-badge--${slot.difficulty}`}>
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

      {paused && (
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
