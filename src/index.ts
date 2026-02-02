#!/usr/bin/env node

import { Command } from 'commander';
import { writeCommand } from './commands/write.js';
import { analyzeCommand } from './commands/analyze.js';
import { historyCommand } from './commands/history.js';
import { summarizeCommand } from './commands/summarize.js';
import { saveConfig, loadConfig } from './lib/config.js';
import { closeDb } from './lib/db.js';

const program = new Command();

program
  .name('mood')
  .description('AI-powered journal entry analyzer')
  .version('1.0.0');

program
  .command('write')
  .description('Write a journal entry')
  .option('-m, --message <text>', 'Entry text (skip interactive prompt)')
  .action(async (opts) => {
    try {
      await writeCommand(opts);
    } catch (err: any) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    } finally {
      closeDb();
    }
  });

program
  .command('analyze')
  .description('Analyze unanalyzed entries for mood patterns')
  .action(async () => {
    try {
      await analyzeCommand();
    } catch (err: any) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    } finally {
      closeDb();
    }
  });

program
  .command('history')
  .description('View past entries with mood tags')
  .option('-n, --limit <number>', 'Number of entries to show', '10')
  .option('-a, --all', 'Show all entries')
  .action((opts) => {
    try {
      historyCommand(opts);
    } catch (err: any) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    } finally {
      closeDb();
    }
  });

program
  .command('summarize')
  .description('Generate a summary report of mood trends')
  .option('-s, --stats', 'Show only statistics (skip AI summary)')
  .action(async (opts) => {
    try {
      await summarizeCommand(opts);
    } catch (err: any) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    } finally {
      closeDb();
    }
  });

program
  .command('config')
  .description('Configure mood settings')
  .option('--api-key <key>', 'Set API key')
  .option('--api-url <url>', 'Set API base URL')
  .option('--model <model>', 'Set model name')
  .option('--show', 'Show current config')
  .action((opts) => {
    if (opts.show) {
      const cfg = loadConfig();
      console.log('Current config:');
      console.log(`  API URL: ${cfg.apiBaseUrl}`);
      console.log(`  API Key: ${cfg.apiKey ? '***' + cfg.apiKey.slice(-4) : '(not set)'}`);
      console.log(`  Model:   ${cfg.model}`);
      return;
    }

    const updates: Record<string, string> = {};
    if (opts.apiKey) updates.apiKey = opts.apiKey;
    if (opts.apiUrl) updates.apiBaseUrl = opts.apiUrl;
    if (opts.model) updates.model = opts.model;

    if (Object.keys(updates).length === 0) {
      console.log('No config options specified. Use --show to view or --help for options.');
      return;
    }

    saveConfig(updates);
    console.log('✅ Config updated');
  });

program.parse();
