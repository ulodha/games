import { WORD_BANK } from '../data/words';
import {
  DIFFICULTY_POINTS,
  type DealtCard,
  type Difficulty,
} from './types';

const STORAGE_KEY = 'rapid-charades-used-words-v1';

type UsedWordsMap = Record<Difficulty, string[]>;

function emptyUsedMap(): UsedWordsMap {
  return { easy: [], medium: [], hard: [] };
}

function loadUsedWords(): UsedWordsMap {
  if (typeof localStorage === 'undefined') return emptyUsedMap();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyUsedMap();
    const parsed = JSON.parse(raw) as Partial<UsedWordsMap>;
    return {
      easy: Array.isArray(parsed.easy) ? parsed.easy : [],
      medium: Array.isArray(parsed.medium) ? parsed.medium : [],
      hard: Array.isArray(parsed.hard) ? parsed.hard : [],
    };
  } catch {
    return emptyUsedMap();
  }
}

function saveUsedWords(used: UsedWordsMap) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(used));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetUsedWords() {
  saveUsedWords(emptyUsedMap());
}

export function getDeckStats(): Record<
  Difficulty,
  { total: number; remaining: number }
> {
  const used = loadUsedWords();
  return {
    easy: {
      total: WORD_BANK.easy.length,
      remaining: Math.max(0, WORD_BANK.easy.length - used.easy.length),
    },
    medium: {
      total: WORD_BANK.medium.length,
      remaining: Math.max(0, WORD_BANK.medium.length - used.medium.length),
    },
    hard: {
      total: WORD_BANK.hard.length,
      remaining: Math.max(0, WORD_BANK.hard.length - used.hard.length),
    },
  };
}

function pickRandomIndex(length: number, rng: () => number): number {
  return Math.floor(rng() * length);
}

function drawTwoWords(
  difficulty: Difficulty,
  used: UsedWordsMap,
  excludeWords: Set<string>,
  rng: () => number,
): [string, string] {
  const allWords = WORD_BANK[difficulty];
  const usedSet = new Set(used[difficulty]);

  let pool = allWords.filter((w) => !usedSet.has(w) && !excludeWords.has(w));
  if (pool.length < 2) {
    // Reshuffle this difficulty tier while keeping words already in the current hand excluded
    used[difficulty] = [];
    pool = allWords.filter((w) => !excludeWords.has(w));
  }

  const firstIdx = pickRandomIndex(pool.length, rng);
  const word1 = pool[firstIdx];
  pool.splice(firstIdx, 1);

  const secondIdx = pickRandomIndex(pool.length, rng);
  const word2 = pool[secondIdx];

  excludeWords.add(word1);
  excludeWords.add(word2);
  used[difficulty].push(word1, word2);

  return [word1, word2];
}

/**
 * Deals a single two-sided card of the given difficulty (front face selected by default).
 * Avoids any words in `excludeWords` and persists used words unless `persist` is false.
 */
export function dealSingleCard(
  difficulty: Difficulty,
  options?: {
    excludeWords?: Iterable<string>;
    rng?: () => number;
    persist?: boolean;
  },
): DealtCard {
  const rng = options?.rng ?? Math.random;
  const persist = options?.persist ?? true;
  const used = persist ? loadUsedWords() : emptyUsedMap();
  const excludeWords = new Set(options?.excludeWords ?? []);
  const optionsPair = drawTwoWords(difficulty, used, excludeWords, rng);

  if (persist) {
    saveUsedWords(used);
  }

  return {
    id: `card-${Date.now()}-${Math.floor(rng() * 100000)}`,
    difficulty,
    points: DIFFICULTY_POINTS[difficulty],
    options: optionsPair,
    chosenIndex: 0,
  };
}

/**
 * Deals 4 cards matching the player's chosen difficulty for each slot.
 * Each card contains 2 distinct words of that exact difficulty.
 * Persists used words to localStorage so turns do not repeat words
 * until a tier's deck is exhausted and reshuffled.
 */
export function dealFourCards(
  slotDifficulties: [Difficulty, Difficulty, Difficulty, Difficulty],
  options?: {
    rng?: () => number;
    persist?: boolean;
  },
): DealtCard[] {
  const rng = options?.rng ?? Math.random;
  const persist = options?.persist ?? true;
  const used = persist ? loadUsedWords() : emptyUsedMap();
  const handWords = new Set<string>();

  const cards: DealtCard[] = slotDifficulties.map((difficulty, idx) => ({
    id: `card-${Date.now()}-${idx}-${Math.floor(rng() * 10000)}`,
    difficulty,
    points: DIFFICULTY_POINTS[difficulty],
    options: drawTwoWords(difficulty, used, handWords, rng),
    chosenIndex: null,
  }));

  if (persist) {
    saveUsedWords(used);
  }

  return cards;
}
