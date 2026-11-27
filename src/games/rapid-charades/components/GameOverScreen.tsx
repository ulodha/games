import { summarizeMatch } from '../engine/gameEngine';
import type { Team, TurnRecord } from '../engine/types';

interface GameOverScreenProps {
  teams: readonly Team[];
  history: readonly TurnRecord[];
  onPlayTiebreaker: () => void;
  onPlayAgain: () => void;
  onChangeSetup: () => void;
  onBackToHub: () => void;
}

export function GameOverScreen({
  teams,
  history,
  onPlayTiebreaker,
  onPlayAgain,
  onChangeSetup,
  onBackToHub,
}: GameOverScreenProps) {
  const summary = summarizeMatch(teams, history);
  const topLeader = summary.leaders[0];

  return (
    <div className="rc-screen">
      <section className="card-surface gameover-hero">
        <div className="gameover-trophy" aria-hidden="true">
          {summary.isTie ? '🤝' : '🏆'}
        </div>
        {summary.isTie ? (
          <>
            <h1>It&apos;s a Tie!</h1>
            <p className="gameover-sub">
              {summary.leaders.map((t) => t.name).join(' & ')} are locked at{' '}
              {topLeader?.score ?? 0} points!
            </p>
          </>
        ) : (
          <>
            <span
              className="team-pill"
              style={{ backgroundColor: topLeader?.color }}
            >
              Winner
            </span>
            <h1>{topLeader?.name} Wins!</h1>
            <p className="gameover-sub">
              Final score: {topLeader?.score ?? 0} points
            </p>
          </>
        )}
      </section>

      <section className="card-surface rc-panel">
        <h2>Final Standings</h2>
        <div className="standings-list">
          {summary.rankedTeams.map((team, idx) => (
            <div key={team.id} className="standing-row">
              <span className="standing-rank">#{idx + 1}</span>
              <span
                className="team-swatch"
                style={{ backgroundColor: team.color }}
              />
              <strong className="standing-name">{team.name}</strong>
              <span className="standing-pts">{team.score} pts</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card-surface rc-panel">
        <h2>Match Highlights</h2>
        <div className="highlights-grid">
          <div className="highlight-stat">
            <strong>{summary.hardWordsSnatched}</strong>
            <span>Hard 3-pt words snatched</span>
          </div>
          <div className="highlight-stat">
            <strong>{summary.perfectSweeps}</strong>
            <span>4-for-4 clean sweeps</span>
          </div>
          {summary.closestSnatch && (
            <div className="highlight-stat highlight-stat--wide">
              <strong>
                &ldquo;{summary.closestSnatch.word}&rdquo; (
                {summary.closestSnatch.remainingSec.toFixed(1)}s left)
              </strong>
              <span>Closest buzzer save · {summary.closestSnatch.teamName}</span>
            </div>
          )}
        </div>
      </section>

      <div className="gameover-actions">
        {summary.isTie && (
          <button
            type="button"
            className="btn btn--primary btn--lg btn--full"
            onClick={onPlayTiebreaker}
          >
            ⚡ Play Sudden-Death Tiebreaker Round
          </button>
        )}
        <button
          type="button"
          className="btn btn--go btn--lg btn--full"
          onClick={onPlayAgain}
        >
          Play Again (Same Teams)
        </button>
        <div className="gameover-secondary-row">
          <button
            type="button"
            className="btn btn--ghost btn--full"
            onClick={onChangeSetup}
          >
            Edit Teams &amp; Rules
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--full"
            onClick={onBackToHub}
          >
            All Games
          </button>
        </div>
      </div>
    </div>
  );
}
