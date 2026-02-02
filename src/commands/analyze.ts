import { getUnanalyzedEntries, updateEntryAnalysis } from '../lib/db.js';
import { analyzeEntry } from '../lib/llm.js';

export async function analyzeCommand(): Promise<void> {
  const entries = getUnanalyzedEntries();

  if (entries.length === 0) {
    console.log('✨ All entries are already analyzed!');
    return;
  }

  console.log(`🔍 Analyzing ${entries.length} unanalyzed ${entries.length === 1 ? 'entry' : 'entries'}...\n`);

  let success = 0;
  let failed = 0;

  for (const entry of entries) {
    try {
      process.stdout.write(`  Entry #${entry.id}... `);
      const result = await analyzeEntry(entry.text);
      updateEntryAnalysis(entry.id, result.tags, result.mood_score);

      const scoreEmoji = moodEmoji(result.mood_score);
      console.log(`${scoreEmoji} [${result.mood_score.toFixed(2)}] ${result.tags.join(', ')}`);
      success++;
    } catch (err: any) {
      console.log(`❌ Error: ${err.message}`);
      failed++;
    }
  }

  console.log(`\n✅ Done: ${success} analyzed${failed > 0 ? `, ${failed} failed` : ''}`);
}

function moodEmoji(score: number): string {
  if (score >= 0.5) return '😊';
  if (score >= 0.1) return '🙂';
  if (score >= -0.1) return '😐';
  if (score >= -0.5) return '😟';
  return '😢';
}
