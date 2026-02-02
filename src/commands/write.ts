import { createInterface } from 'node:readline';
import { insertEntry } from '../lib/db.js';

export async function writeCommand(opts: { message?: string }): Promise<void> {
  let text: string;

  if (opts.message) {
    text = opts.message;
  } else if (!process.stdin.isTTY) {
    // piped input
    text = await readStdin();
  } else {
    // interactive
    text = await interactivePrompt();
  }

  text = text.trim();
  if (!text) {
    console.error('Empty entry — nothing saved.');
    process.exit(1);
  }

  const entry = insertEntry(text);
  console.log(`✅ Entry #${entry.id} saved (${entry.created_at})`);
}

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk) => (data += chunk));
    process.stdin.on('end', () => resolve(data));
  });
}

function interactivePrompt(): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    console.log('📝 Write your journal entry (press Enter twice to save):\n');
    const lines: string[] = [];
    let emptyCount = 0;

    rl.on('line', (line) => {
      if (line === '') {
        emptyCount++;
        if (emptyCount >= 2) {
          rl.close();
          resolve(lines.join('\n'));
          return;
        }
      } else {
        // add back any single empty lines that were between content
        for (let i = 0; i < emptyCount; i++) lines.push('');
        emptyCount = 0;
        lines.push(line);
      }
    });

    rl.on('close', () => resolve(lines.join('\n')));
  });
}
