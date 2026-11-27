import { unlockAudio } from '../../../lib/audio';
import {
  SPEED_SCHEDULES,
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

const ROUND_OPTIONS = [2, 4, 6] as const;
const SPEED_OPTIONS: SpeedPreset[] = ['fast', 'classic', 'relaxed'];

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
  const totalRemaining =
    deckStats.easy.remaining +
    deckStats.medium.remaining +
    deckStats.hard.remaining;
  const totalWords =
    deckStats.easy.total + deckStats.medium.total + deckStats.hard.total;

  return (
    <div className="rc-screen">
      <header className="rc-topbar">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onBackToHub}
        >
          ← Games
        </button>
        <div className="rc-topbar-title">
          <span aria-hidden="true">🎭</span> Rapid Charades
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onOpenRules}
          aria-label="Game rules"
        >
          ? Rules
        </button>
      </header>

      <section className="card-surface rc-panel">
        <div className="rc-section-head">
          <h2>Teams</h2>
          {teams.length < TEAM_PALETTE.length && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onAddTeam}
            >
              + Add Team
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
                  className="btn btn--ghost btn--sm"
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

      <section className="card-surface rc-panel">
        <h2>Turns per Team</h2>
        <div className="segmented-grid segmented-grid--3">
          {ROUND_OPTIONS.map((rounds) => (
            <button
              key={rounds}
              type="button"
              className={`seg-btn ${
                config.roundsPerTeam === rounds ? 'seg-btn--active' : ''
              }`}
              onClick={() => onUpdateConfig({ roundsPerTeam: rounds })}
            >
              <strong>{rounds} Turns</strong>
              <span>{rounds * teams.length} total</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card-surface rc-panel">
        <h2>Mimer Rack Speed</h2>
        <div className="segmented-grid segmented-grid--3">
          {SPEED_OPTIONS.map((preset) => {
            const info = SPEED_SCHEDULES[preset];
            return (
              <button
                key={preset}
                type="button"
                className={`seg-btn ${
                  config.speedPreset === preset ? 'seg-btn--active' : ''
                }`}
                onClick={() => onUpdateConfig({ speedPreset: preset })}
              >
                <strong>
                  {info.label} ({info.totalSec}s)
                </strong>
                <span>{info.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card-surface rc-panel rc-panel--row">
        <label className="toggle-row">
          <div>
            <strong>Sound Effects</strong>
            <span className="muted-sub">Ticks, snatch chimes &amp; clunks</span>
          </div>
          <input
            type="checkbox"
            className="toggle-check"
            checked={config.soundEnabled}
            onChange={(e) => onUpdateConfig({ soundEnabled: e.target.checked })}
          />
        </label>

        <label className="toggle-row">
          <div>
            <strong>Haptic Buzz</strong>
            <span className="muted-sub">Vibration on mobile devices</span>
          </div>
          <input
            type="checkbox"
            className="toggle-check"
            checked={config.hapticsEnabled}
            onChange={(e) =>
              onUpdateConfig({ hapticsEnabled: e.target.checked })
            }
          />
        </label>

        <div className="deck-row">
          <div>
            <strong>Offline Word Deck</strong>
            <span className="muted-sub">
              {totalRemaining} / {totalWords} fresh words left (E{' '}
              {deckStats.easy.remaining} · M {deckStats.medium.remaining} · H{' '}
              {deckStats.hard.remaining})
            </span>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onResetDeck}
            disabled={totalRemaining === totalWords}
          >
            Reshuffle
          </button>
        </div>
      </section>

      <button
        type="button"
        className="btn btn--go btn--lg btn--full"
        onClick={() => {
          unlockAudio();
          onStartGame();
        }}
      >
        Start Game →
      </button>
    </div>
  );
}
