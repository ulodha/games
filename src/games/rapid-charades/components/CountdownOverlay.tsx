import { useEffect, useState } from 'react';
import { playCountdown } from '../../../lib/audio';
import { vibrate } from '../../../lib/haptics';
import type { Team } from '../engine/types';

interface CountdownOverlayProps {
  activeTeam: Team;
  onComplete: () => void;
}

const STEPS = ['3', '2', '1', 'ACT!'] as const;

export function CountdownOverlay({
  activeTeam,
  onComplete,
}: CountdownOverlayProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const label = STEPS[stepIdx];
    playCountdown(label === 'ACT!');
    vibrate(label === 'ACT!' ? [40, 30, 60] : 20);

    const delay = label === 'ACT!' ? 420 : 620;
    const timer = window.setTimeout(() => {
      if (stepIdx < STEPS.length - 1) {
        setStepIdx((prev) => prev + 1);
      } else {
        onComplete();
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [stepIdx, onComplete]);

  const current = STEPS[stepIdx];

  return (
    <div className="countdown-screen" onClick={onComplete}>
      <span
        className="team-pill"
        style={{ backgroundColor: activeTeam.color }}
      >
        {activeTeam.name}
      </span>
      <div
        key={current}
        className={`countdown-number ${
          current === 'ACT!' ? 'countdown-number--go' : ''
        }`}
      >
        {current}
      </div>
      <p className="countdown-hint">
        Hold or prop phone facing you • Tap anywhere to start now
      </p>
    </div>
  );
}
