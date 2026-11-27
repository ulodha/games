import { GAMES_CATALOG } from '../games/registry';
import { usePwaInstall } from '../lib/pwa';
import type { AppRoute } from '../lib/router';
import './LandingPage.css';

interface LandingPageProps {
  onNavigate: (to: AppRoute) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  usePwaInstall();

  const featuredGame = GAMES_CATALOG.find(
    (game) => game.status === 'live' && game.route,
  );

  return (
    <div className="page-shell landing">
      <header className="landing-header">
        <div className="party-title-wrap">
          <span className="party-sparkle party-sparkle--tl" aria-hidden="true">
            ✨
          </span>
          <h1 className="party-title">
            <span className="party-title-text">Party Games</span>
          </h1>
          <span className="party-sparkle party-sparkle--br" aria-hidden="true">
            🎲
          </span>
        </div>
      </header>

      <main className="landing-stage">
        {featuredGame && featuredGame.route && (
          <button
            type="button"
            className="game-tile"
            onClick={() => onNavigate(featuredGame.route!)}
          >
            <div className="game-tile-art-frame">
              <img
                src="/images/rapid-charades-tile.jpg"
                alt={featuredGame.title}
                className="game-tile-art"
              />
            </div>
            <div className="game-tile-label">{featuredGame.title}</div>
          </button>
        )}
      </main>
    </div>
  );
}
