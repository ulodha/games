import { describe, expect, it } from 'vitest';
import { WORD_BANK } from '../../data/words';
import { dealFourCards, dealSingleCard } from '../deck';
import { DIFFICULTY_POINTS } from '../types';

describe('Rapid Charades word bank & deck', () => {
  it('contains 200 unique words in each difficulty tier with zero cross-tier duplicates', () => {
    expect(WORD_BANK.easy.length).toBe(200);
    expect(WORD_BANK.medium.length).toBe(200);
    expect(WORD_BANK.hard.length).toBe(200);

    const easySet = new Set(WORD_BANK.easy.map((w) => w.toLowerCase()));
    const mediumSet = new Set(WORD_BANK.medium.map((w) => w.toLowerCase()));
    const hardSet = new Set(WORD_BANK.hard.map((w) => w.toLowerCase()));

    expect(easySet.size).toBe(WORD_BANK.easy.length);
    expect(mediumSet.size).toBe(WORD_BANK.medium.length);
    expect(hardSet.size).toBe(WORD_BANK.hard.length);

    for (const w of easySet) {
      expect(mediumSet.has(w)).toBe(false);
      expect(hardSet.has(w)).toBe(false);
    }
    for (const w of mediumSet) {
      expect(hardSet.has(w)).toBe(false);
    }
  });

  it('deals 4 cards matching slot difficulties with 2 distinct words of the same tier', () => {
    const cards = dealFourCards(['easy', 'medium', 'hard', 'medium'], {
      persist: false,
    });

    expect(cards).toHaveLength(4);

    const allWords = new Set<string>();
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const expectedDiff = (['easy', 'medium', 'hard', 'medium'] as const)[i];
      expect(card.difficulty).toBe(expectedDiff);
      expect(card.points).toBe(DIFFICULTY_POINTS[expectedDiff]);
      expect(card.chosenIndex).toBeNull();
      expect(card.options).toHaveLength(2);
      expect(card.options[0]).not.toBe(card.options[1]);
      expect(WORD_BANK[expectedDiff]).toContain(card.options[0]);
      expect(WORD_BANK[expectedDiff]).toContain(card.options[1]);
      allWords.add(card.options[0]);
      allWords.add(card.options[1]);
    }

    expect(allWords.size).toBe(8);
  });

  it('never duplicates words within a single 4-card all-hard deal', () => {
    const cards = dealFourCards(['hard', 'hard', 'hard', 'hard'], {
      persist: false,
    });
    const seen = cards.flatMap((c) => c.options);
    expect(new Set(seen).size).toBe(8);
  });

  it('deals single flip cards with front side selected and respects excludeWords across slots', () => {
    const excludeWords = new Set<string>();
    const tiers = ['easy', 'medium', 'hard', 'medium'] as const;

    for (const tier of tiers) {
      const card = dealSingleCard(tier, { excludeWords, persist: false });
      expect(card.difficulty).toBe(tier);
      expect(card.points).toBe(DIFFICULTY_POINTS[tier]);
      expect(card.chosenIndex).toBe(0);
      expect(card.options[0]).not.toBe(card.options[1]);
      expect(WORD_BANK[tier]).toContain(card.options[0]);
      expect(WORD_BANK[tier]).toContain(card.options[1]);
      expect(excludeWords.has(card.options[0])).toBe(false);
      expect(excludeWords.has(card.options[1])).toBe(false);
      excludeWords.add(card.options[0]);
      excludeWords.add(card.options[1]);
    }

    expect(excludeWords.size).toBe(8);
  });
});
