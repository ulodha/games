import { useState } from 'react';
import { unlockAudio } from '../../../lib/audio';
import {
  TEAM_PALETTE,
  type Difficulty,
  type GameConfig,
  type SpeedPreset,
  type Team,
} from '../engine/types';

interface SetupScreenProps {
  teams: Team[];
  config: GameConfig;
  deckStats: Record<Difficulty, { total: number; remaining: number }>;
  onUpdateTeamName: (teamId: string, name: string) => void;
  onAddTeam: () => void;
  onRemoveTeam: (teamId: string) => void;
  onUpdateConfig: (patch: Partial<GameConfig>) => void;
  onResetDeck: () => void;
  onStartGame: () => void;
  onOpenRules: () => void;
  onBackToHub: () => void;
}

const ROUND_OPTIONS = [null, 2, 4, 6] as const;
const SPEED_OPTIONS: SpeedPreset[] = ['fast', 'classic', 'relaxed'];

const SPEED_META: Record<
  SpeedPreset,
  { label: string; sec: number; theme: string }
> = {
  fast: {
    label: 'FAST',
    sec: 22,
    theme: 'coral',
  },
  classic: {
    label: 'CLASSIC',
    sec: 30,
    theme: 'amber',
  },
  relaxed: {
    label: 'RELAXED',
    sec: 42,
    theme: 'teal',
  },
};

const ROUND_THEMES: Record<number, string> = {
  2: 'sky',
  4: 'emerald',
  6: 'violet',
};

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function CycleIcon() {
  return (
    <svg className="combo-cycle-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

function TurnsIcon({ endless }: { endless: boolean }) {
  if (endless) {
    return (
      <svg
        className="combo-main-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
      </svg>
    );
  }
  return (
    <svg className="combo-main-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="12" height="15" rx="2.5" />
      <path d="M9 3h10a2 2 0 0 1 2 2v12" />
    </svg>
  );
}

function SpeedIcon({ preset }: { preset: SpeedPreset }) {
  if (preset === 'fast') {
    return (
      <svg className="combo-main-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
      </svg>
    );
  }
  if (preset === 'classic') {
    return (
      <svg className="combo-main-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5" />
        <path d="M9 2h6" />
      </svg>
    );
  }
  return (
    <svg className="combo-main-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12c2.5-3 5.5-3 8 0s5.5 3 8 0 3.5-2 4-1" />
      <path d="M2 17c2.5-3 5.5-3 8 0s5.5 3 8 0 3.5-2 4-1" />
    </svg>
  );
}

function SoundIcon({ enabled }: { enabled: boolean }) {
  if (enabled) {
    return (
      <svg className="dock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
    );
  }
  return (
    <svg className="dock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  );
}

function BuzzIcon({ enabled }: { enabled: boolean }) {
  return (
    <svg className="dock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="4" width="10" height="16" rx="2" fill={enabled ? 'currentColor' : 'none'} fillOpacity={enabled ? 0.18 : 0} />
      <line x1="11" y1="17" x2="13" y2="17" />
      {enabled ? (
        <>
          <path d="M3.5 8.5L2 10l1.5 1.5L2 13l1.5 1.5" />
          <path d="M20.5 8.5L22 10l-1.5 1.5L22 13l-1.5 1.5" />
        </>
      ) : (
        <line x1="3" y1="4" x2="21" y2="20" />
      )}
    </svg>
  );
}

function ShuffleIcon() {
  return (
    <svg className="dock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 3 21 3 21 8" />
      <line x1="4" y1="20" x2="21" y2="3" />
      <polyline points="21 16 21 21 16 21" />
      <line x1="15" y1="15" x2="21" y2="21" />
      <line x1="4" y1="4" x2="9" y2="9" />
    </svg>
  );
}

export function SetupScreen({
  teams,
  config,
  deckStats,
  onUpdateTeamName,
  onAddTeam,
  onRemoveTeam,
  onUpdateConfig,
  onResetDeck,
  onStartGame,
  onOpenRules,
  onBackToHub,
}: SetupScreenProps) {
  const [shuffleSpin, setShuffleSpin] = useState(false);

  const totalRemaining =
    deckStats.easy.remaining +
    deckStats.medium.remaining +
    deckStats.hard.remaining;
  const totalWords =
    deckStats.easy.total + deckStats.medium.total + deckStats.hard.total;

  const roundIdx = ROUND_OPTIONS.indexOf(
    config.roundsPerTeam as (typeof ROUND_OPTIONS)[number],
  );
  const currentRoundIdx = roundIdx >= 0 ? roundIdx : 0;
  const nextRounds =
    ROUND_OPTIONS[(currentRoundIdx + 1) % ROUND_OPTIONS.length];

  const speedIdx = SPEED_OPTIONS.indexOf(config.speedPreset);
  const currentSpeedIdx = speedIdx >= 0 ? speedIdx : 1;
  const nextSpeed = SPEED_OPTIONS[(currentSpeedIdx + 1) % SPEED_OPTIONS.length];
  const speedInfo = SPEED_META[config.speedPreset];
  const isEndless = config.roundsPerTeam === null;
  const roundTheme = isEndless
    ? 'indigo'
    : (ROUND_THEMES[config.roundsPerTeam!] ?? 'emerald');

  const handleShuffle = () => {
    setShuffleSpin(true);
    onResetDeck();
    window.setTimeout(() => setShuffleSpin(false), 450);
  };

  return (
    <div className="rc-screen rc-setup">
      <header className="rc-topbar">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={onBackToHub}
          aria-label="Back to Party Games"
        >
          <BackIcon />
        </button>

        <h1 className="rc-game-logo">Rapid Charades</h1>

        <button
          type="button"
          className="icon-circle-btn"
          onClick={onOpenRules}
          aria-label="How to play"
        >
          ?
        </button>
      </header>

      <section className="card-surface rc-panel rc-teams-panel">
        <div className="rc-section-head">
          <h2>Teams</h2>
          {teams.length < TEAM_PALETTE.length && (
            <button
              type="button"
              className="btn btn--ghost btn--sm rc-add-team-btn"
              onClick={onAddTeam}
              aria-label="Add team"
            >
              + Team
            </button>
          )}
        </div>
        <div className="team-inputs">
          {teams.map((team, idx) => (
            <div key={team.id} className="team-input-row">
              <span
                className="team-swatch"
                style={{ backgroundColor: team.color }}
                aria-hidden="true"
              />
              <input
                type="text"
                className="team-input"
                value={team.name}
                maxLength={20}
                aria-label={`Team ${idx + 1} name`}
                placeholder={TEAM_PALETTE[idx]?.defaultName ?? `Team ${idx + 1}`}
                onChange={(e) => onUpdateTeamName(team.id, e.target.value)}
              />
              {teams.length > 2 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm rc-remove-team-btn"
                  onClick={() => onRemoveTeam(team.id)}
                  aria-label={`Remove ${team.name}`}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="combo-grid" aria-label="Game mode combos">
        <button
          type="button"
          className={`combo-btn combo-btn--${roundTheme}`}
          onClick={() => onUpdateConfig({ roundsPerTeam: nextRounds })}
          aria-label={
            isEndless
              ? 'Turns: Endless, play until you stop. Tap to switch'
              : `Turns: ${config.roundsPerTeam} per team. Tap to switch`
          }
        >
          <div className="combo-top">
            <TurnsIcon endless={isEndless} />
            <CycleIcon />
          </div>
          <div className="combo-value">
            {isEndless ? '∞ TURNS' : `${config.roundsPerTeam} TURNS`}
          </div>
          <div className="combo-sub">
            {isEndless
              ? 'Play till you stop'
              : `${config.roundsPerTeam! * teams.length} total`}
          </div>
          <div className="combo-dots" aria-hidden="true">
            {ROUND_OPTIONS.map((r) => (
              <span
                key={String(r ?? 'endless')}
                className={`combo-dot ${
                  r === config.roundsPerTeam ? 'combo-dot--active' : ''
                }`}
              />
            ))}
          </div>
        </button>

        <button
          type="button"
          className={`combo-btn combo-btn--${speedInfo.theme}`}
          onClick={() => onUpdateConfig({ speedPreset: nextSpeed })}
          aria-label={`Speed: ${speedInfo.label} ${speedInfo.sec} seconds. Tap to switch`}
        >
          <div className="combo-top">
            <SpeedIcon preset={config.speedPreset} />
            <CycleIcon />
          </div>
          <div className="combo-value">
            {speedInfo.label} · {speedInfo.sec} secs
          </div>
          <div className="combo-dots" aria-hidden="true">
            {SPEED_OPTIONS.map((opt) => (
              <span
                key={opt}
                className={`combo-dot ${
                  opt === config.speedPreset ? 'combo-dot--active' : ''
                }`}
              />
            ))}
          </div>
        </button>
      </section>

      <section className="icon-dock" aria-label="Audio, haptics, and deck">
        <button
          type="button"
          className={`dock-btn ${
            config.soundEnabled ? 'dock-btn--sound-on' : 'dock-btn--off'
          }`}
          onClick={() => onUpdateConfig({ soundEnabled: !config.soundEnabled })}
          aria-label={config.soundEnabled ? 'Mute sound' : 'Unmute sound'}
          aria-pressed={config.soundEnabled}
          title={config.soundEnabled ? 'Sound On' : 'Muted'}
        >
          <SoundIcon enabled={config.soundEnabled} />
        </button>

        <button
          type="button"
          className={`dock-btn ${
            config.hapticsEnabled ? 'dock-btn--buzz-on' : 'dock-btn--off'
          }`}
          onClick={() =>
            onUpdateConfig({ hapticsEnabled: !config.hapticsEnabled })
          }
          aria-label={config.hapticsEnabled ? 'Disable buzz' : 'Enable buzz'}
          aria-pressed={config.hapticsEnabled}
          title={config.hapticsEnabled ? 'Buzz On' : 'Buzz Off'}
        >
          <BuzzIcon enabled={config.hapticsEnabled} />
        </button>

        <button
          type="button"
          className={`dock-btn dock-btn--shuffle ${
            shuffleSpin ? 'dock-btn--spinning' : ''
          }`}
          onClick={handleShuffle}
          disabled={totalRemaining === totalWords}
          aria-label={`Reshuffle deck (${totalRemaining} of ${totalWords} fresh words left)`}
          title={`Reshuffle (${totalRemaining}/${totalWords})`}
        >
          <ShuffleIcon />
          <span className="dock-count-badge">{totalRemaining}</span>
        </button>
      </section>

      <div className="casino-bezel">
        <button
          type="button"
          className="casino-start-btn"
          onClick={() => {
            unlockAudio();
            onStartGame();
          }}
        >
          <span className="casino-start-sheen" aria-hidden="true" />
          <span className="casino-start-label">START</span>
        </button>
      </div>
    </div>
  );
}
