import { GAMES_CATALOG } from '../games/registry';
import { usePwaInstall } from '../lib/pwa';
import type { AppRoute } from '../lib/router';
import './LandingPage.css';

interface LandingPageProps {
  onNavigate: (to: AppRoute) => void;
}

function BannerTail({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`party-banner-tail party-banner-tail--${side}`}
      viewBox="0 0 42 54"
      aria-hidden="true"
    >
      <polygon
        points="2,2 40,2 40,52 2,52 16,27"
        fill="#9f1239"
        stroke="#23212e"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <polygon points="30,2 40,2 40,12" fill="#4c0519" />
    </svg>
  );
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  usePwaInstall();

  const featuredGame = GAMES_CATALOG.find(
    (game) => game.status === 'live' && game.route,
  );

  return (
    <div className="page-shell landing">
      <header className="landing-header">
        <div className="party-banner">
          <BannerTail side="left" />
          <BannerTail side="right" />
          <div className="party-banner-body">
            <span className="party-banner-star" aria-hidden="true">
              ★
            </span>
            <h1 className="party-banner-text">Party Games</h1>
            <span className="party-banner-star" aria-hidden="true">
              ★
            </span>
          </div>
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
