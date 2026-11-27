import type { Team } from '../engine/types';

interface ScoreStripProps {
  teams: readonly Team[];
  activeTeamId?: string;
}

export function ScoreStrip({ teams, activeTeamId }: ScoreStripProps) {
  return (
    <div className="score-strip" aria-label="Team scoreboard">
      {teams.map((team) => {
        const isActive = team.id === activeTeamId;
        return (
          <div
            key={team.id}
            className={`score-chip ${isActive ? 'score-chip--active' : ''}`}
            style={{ '--team-color': team.color } as React.CSSProperties}
          >
            <span className="score-dot" />
            <span className="score-name">{team.name}</span>
            <span className="score-val">{team.score}</span>
          </div>
        );
      })}
    </div>
  );
}
