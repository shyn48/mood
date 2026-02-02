# Mood CLI — Design Document

## Overview
CLI tool for journaling with AI-powered mood analysis.

## Commands
| Command | Description |
|---------|-------------|
| `mood write` | Write a journal entry (interactive or piped) |
| `mood analyze` | Analyze recent entries for mood patterns via LLM |
| `mood history` | View past entries with mood tags |
| `mood summarize` | Generate summary report of mood trends |

## Architecture

### Storage
- SQLite via better-sqlite3 at `~/.mood/mood.db`
- Schema:
  - `entries`: id, text, created_at, tags (JSON), mood_score (float nullable), analyzed_at

### Config
- `~/.mood/config.json`
- Fields: `apiBaseUrl`, `apiKey`, `model`
- Env overrides: `MOOD_API_BASE_URL`, `MOOD_API_KEY`, `MOOD_MODEL`

### Tagging Strategy (Option C)
- `write`: saves entry with no analysis (fast)
- `analyze`: sends unanalyzed entries to LLM, gets mood tags + score, updates DB

### LLM Integration
- OpenAI-compatible chat completions API
- System prompt asks for JSON response: `{ tags: string[], mood_score: number }`
- mood_score: -1.0 (very negative) to 1.0 (very positive)

### Module Structure
```
src/
  index.ts          # CLI entry point (Commander.js)
  commands/
    write.ts        # write command
    analyze.ts      # analyze command
    history.ts      # history command
    summarize.ts    # summarize command
  lib/
    db.ts           # SQLite database layer
    config.ts       # Config loading
    llm.ts          # LLM API client
    types.ts        # Shared types
```
