import { getAnalyzedEntries } from '../lib/db.js';
import { generateSummary } from '../lib/llm.js';
import type { Entry, MoodSummary } from '../lib/types.js';

export async function summarizeCommand(opts: { stats?: boolean }): Promise<void> {
  const entries = getAnalyzedEntries();

  if (entries.length === 0) {
    console.log('📭 No analyzed entries yet. Run: mood analyze');
    return;
  }

  const summary = buildSummary(entries);

  console.log('📊 Mood Summary\n');
  console.log(`  Period: ${summary.periodStart} → ${summary.periodEnd}`);
  console.log(`  Entries: ${summary.totalEntries} total, ${summary.analyzedEntries} analyzed`);

  if (summary.averageMoodScore !== null) {
    console.log(`  Average mood: ${moodEmoji(summary.averageMoodScore)} ${summary.averageMoodScore.toFixed(2)}`);
  }

  console.log(`  Trend: ${trendLabel(summary.moodTrend)}`);

  if (summary.topTags.length > 0) {
    console.log(`  Top themes: ${summary.topTags.map((t) => `#${t.tag}(${t.count})`).join(' ')}`);
  }

  if (!opts.stats) {
    console.log('\n🤖 AI Insight:\n');
    try {
      const entriesText = entries
        .map((e) => `[${e.created_at}] (score: ${e.mood_score}, tags: ${e.tags?.join(', ')}) ${e.text}`)
        .join('\n\n');
      const insight = await generateSummary(entriesText);
      console.log(indent(insight, '  '));
    } catch (err: any) {
      console.log(`  ⚠️  Could not generate AI summary: ${err.message}`);
    }
  }

  console.log();
}

function buildSummary(entries: Entry[]): MoodSummary {
  const scores = entries
    .filter((e) => e.mood_score !== null)
    .map((e) => e.mood_score!);

  const avgScore = scores.length > 0
    ? scores.reduce((a, b) => a + b, 0) / scores.length
    : null;

  // Count tags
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

  // Trend: compare first half vs second half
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

function moodEmoji(score: number): string {
  if (score >= 0.5) return '😊';
  if (score >= 0.1) return '🙂';
  if (score >= -0.1) return '😐';
  if (score >= -0.5) return '😟';
  return '😢';
}

function trendLabel(trend: MoodSummary['moodTrend']): string {
  switch (trend) {
    case 'improving': return '📈 Improving';
    case 'declining': return '📉 Declining';
    case 'stable': return '➡️  Stable';
    case 'insufficient_data': return '❓ Not enough data';
  }
}

function indent(text: string, prefix: string): string {
  return text.split('\n').map((line) => prefix + line).join('\n');
}
