import { GAMES_CATALOG } from '../games/registry';
import { useOnlineStatus, usePwaInstall } from '../lib/pwa';
import type { AppRoute } from '../lib/router';
import './LandingPage.css';

interface LandingPageProps {
  onNavigate: (to: AppRoute) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();
  const isOnline = useOnlineStatus();

  return (
    <div className="page-shell landing">
      <header className="landing-header">
        <div className="landing-brand">
          <span className="brand-badge" aria-hidden="true">
            🎲
          </span>
          <div>
            <h1 className="landing-title">games.lodhas.net</h1>
            <p className="landing-subtitle">Tabletop &amp; party PWA games</p>
          </div>
        </div>

        <div className="landing-header-actions">
          {canInstall && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => void promptInstall()}
            >
              + Install App
            </button>
          )}
          {isStandalone && (
            <span className="pill" title="Running as an installed app">
              ✓ Installed
            </span>
          )}
        </div>
      </header>

      <section className="landing-hero card-surface">
        <p className="hero-kicker">GAME NIGHT READY</p>
        <h2 className="hero-heading">
          Zero sign-up. Pass one phone. Play anywhere — even offline.
        </h2>
        <p className="hero-copy">
          Bright tabletop party games built to load instantly in your browser or
          install straight to your home screen.
        </p>
      </section>

      <main className="games-grid" aria-label="Available games">
        {GAMES_CATALOG.map((game) => {
          const isLive = game.status === 'live' && game.route;
          return (
            <article
              key={game.id}
              className={`game-card card-surface ${
                isLive ? 'game-card--live' : 'game-card--soon'
              }`}
            >
              <div
                className="game-card-ribbon"
                style={{ backgroundColor: game.accent }}
              />
              <div className="game-card-body">
                <div className="game-card-top">
                  <span className="game-icon" aria-hidden="true">
                    {game.icon}
                  </span>
                  <span
                    className={`status-badge ${
                      isLive ? 'status-badge--live' : 'status-badge--soon'
                    }`}
                  >
                    {isLive ? 'LIVE' : 'COMING SOON'}
                  </span>
                </div>

                <h3 className="game-card-title">{game.title}</h3>
                <p className="game-card-tagline">{game.tagline}</p>
                <p className="game-card-desc">{game.description}</p>

                <div className="game-card-tags">
                  {game.tags.map((tag) => (
                    <span key={tag} className="pill pill--muted">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="game-card-footer">
                  {isLive && game.route ? (
                    <button
                      type="button"
                      className="btn btn--primary btn--full"
                      onClick={() => onNavigate(game.route!)}
                    >
                      Play {game.title} →
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--full"
                      disabled
                    >
                      In the Workshop
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </main>

      <footer className="landing-footer">
        <a
          href="https://lodhas.net"
          target="_blank"
          rel="noreferrer"
          className="footer-link"
        >
          lodhas.net
        </a>
        <span aria-hidden="true">•</span>
        <span className="footer-status">
          <span
            className={`status-dot ${isOnline ? 'status-dot--on' : 'status-dot--off'}`}
          />
          {isOnline ? 'Offline Ready ✓' : 'Offline Mode Active ✓'}
        </span>
      </footer>
    </div>
  );
}
