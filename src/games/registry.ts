import type { AppRoute } from '../lib/router';

export interface GameMeta {
  id: string;
  title: string;
  tagline: string;
  description: string;
  route?: AppRoute;
  status: 'live' | 'coming-soon';
  accent: string;
  icon: string;
  tags: string[];
}

export const GAMES_CATALOG: GameMeta[] = [
  {
    id: 'rapid-charades',
    title: 'Rapid Charades',
    tagline: 'Act fast before the rack swallows your cards!',
    description:
      'Pick Easy, Medium, or Hard for 4 slots, choose your words, and snatch each card as teammates guess before the staggered timer drops them.',
    route: '/rapid-charades',
    status: 'live',
    accent: '#F59E0B',
    icon: '🎭',
    tags: ['4+ Players', '15 min', '1 Phone', 'Offline'],
  },
  {
    id: 'word-relay',
    title: 'One-Word Clues',
    tagline: 'Give a single clue without colliding with friends.',
    description:
      'Cooperative party guessing where duplicate clues cancel out before the guesser sees them.',
    status: 'coming-soon',
    accent: '#0EA5E9',
    icon: '💡',
    tags: ['3–8 Players', '10 min', 'Pass & Play'],
  },
  {
    id: 'bluff-grid',
    title: 'Odd One Out',
    tagline: 'Spot the player faking their way through the prompt.',
    description:
      'Everyone gets the secret topic except one player. Talk fast, ask sharp questions, and vote.',
    status: 'coming-soon',
    accent: '#10B981',
    icon: '🕵️',
    tags: ['4–10 Players', '10 min', 'Party'],
  },
];
