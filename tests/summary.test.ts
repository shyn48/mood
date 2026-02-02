import { describe, it, expect } from 'vitest';
import type { Entry, MoodSummary } from '../src/lib/types.js';

function buildSummary(entries: Entry[]): MoodSummary {
  const scores = entries
    .filter((e) => e.mood_score !== null)
    .map((e) => e.mood_score!);

  const avgScore = scores.length > 0
    ? scores.reduce((a, b) => a + b, 0) / scores.length
    : null;

  const tagCounts = new Map<string, number>();
  for (const e of entries) {
    if (e.tags) {
      for (const tag of e.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      }
    }
  }
  const topTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));

  let moodTrend: MoodSummary['moodTrend'] = 'insufficient_data';
  if (scores.length >= 4) {
    const mid = Math.floor(scores.length / 2);
    const firstHalf = scores.slice(0, mid);
    const secondHalf = scores.slice(mid);
    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    const diff = avgSecond - avgFirst;
    if (diff > 0.15) moodTrend = 'improving';
    else if (diff < -0.15) moodTrend = 'declining';
    else moodTrend = 'stable';
  }

  const dates = entries.map((e) => e.created_at).sort();

  return {
    totalEntries: entries.length,
    analyzedEntries: entries.length,
    averageMoodScore: avgScore,
    topTags,
    moodTrend,
    periodStart: dates[0]!,
    periodEnd: dates[dates.length - 1]!,
  };
}

const makeEntry = (overrides: Partial<Entry>): Entry => ({
  id: 1,
  text: 'test',
  created_at: '2025-01-01',
  tags: null,
  mood_score: null,
  analyzed_at: null,
  ...overrides,
});

describe('Summary builder', () => {
  it('should calculate average mood score', () => {
    const entries = [
      makeEntry({ id: 1, mood_score: 0.5, tags: ['happy'], created_at: '2025-01-01' }),
      makeEntry({ id: 2, mood_score: -0.5, tags: ['sad'], created_at: '2025-01-02' }),
    ];
    const summary = buildSummary(entries);
    expect(summary.averageMoodScore).toBe(0);
  });

  it('should count top tags', () => {
    const entries = [
      makeEntry({ id: 1, tags: ['happy', 'grateful'], mood_score: 0.8, created_at: '2025-01-01' }),
      makeEntry({ id: 2, tags: ['happy', 'work'], mood_score: 0.5, created_at: '2025-01-02' }),
      makeEntry({ id: 3, tags: ['grateful', 'happy'], mood_score: 0.7, created_at: '2025-01-03' }),
    ];
    const summary = buildSummary(entries);
    expect(summary.topTags[0].tag).toBe('happy');
    expect(summary.topTags[0].count).toBe(3);
  });

  it('should detect improving trend', () => {
    const entries = [
      makeEntry({ id: 1, mood_score: -0.5, created_at: '2025-01-01' }),
      makeEntry({ id: 2, mood_score: -0.3, created_at: '2025-01-02' }),
      makeEntry({ id: 3, mood_score: 0.3, created_at: '2025-01-03' }),
      makeEntry({ id: 4, mood_score: 0.7, created_at: '2025-01-04' }),
    ];
    const summary = buildSummary(entries);
    expect(summary.moodTrend).toBe('improving');
  });

  it('should return insufficient_data for < 4 entries', () => {
    const entries = [
      makeEntry({ id: 1, mood_score: 0.5, created_at: '2025-01-01' }),
    ];
    const summary = buildSummary(entries);
    expect(summary.moodTrend).toBe('insufficient_data');
  });
});
