import { getEntries } from '../lib/db.js';

export function historyCommand(opts: { limit?: string; all?: boolean }): void {
  const limit = opts.all ? undefined : parseInt(opts.limit || '10', 10);
  const entries = getEntries({ limit });

  if (entries.length === 0) {
    console.log('📭 No entries yet. Write one with: mood write');
    return;
  }

  console.log(`📖 Journal entries (${entries.length}):\n`);

  for (const entry of entries) {
    const date = entry.created_at;
    const preview = entry.text.length > 80
      ? entry.text.substring(0, 80).replace(/\n/g, ' ') + '...'
      : entry.text.replace(/\n/g, ' ');

    const scoreStr = entry.mood_score !== null
      ? `${moodEmoji(entry.mood_score)} ${entry.mood_score.toFixed(2)}`
      : '⏳ unanalyzed';

    const tagsStr = entry.tags && entry.tags.length > 0
      ? entry.tags.map((t) => `#${t}`).join(' ')
      : '';

    console.log(`  #${entry.id}  ${date}  ${scoreStr}`);
    console.log(`      ${preview}`);
    if (tagsStr) console.log(`      ${tagsStr}`);
    console.log();
  }
}

function moodEmoji(score: number): string {
  if (score >= 0.5) return '😊';
  if (score >= 0.1) return '🙂';
  if (score >= -0.1) return '😐';
  if (score >= -0.5) return '😟';
  return '😢';
}
