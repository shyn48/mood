# mood 🧠

AI-powered journal entry analyzer CLI. Write journal entries, then use an LLM to analyze mood patterns and trends.

## Install

```bash
npm install -g @shyn48/mood
```

Or clone and build locally:

```bash
git clone https://github.com/shyn48/mood.git
cd mood
npm install
npm run build
npm link
```

## Setup

Configure your OpenAI-compatible API:

```bash
mood config --api-key sk-your-key
mood config --api-url https://api.openai.com/v1  # default
mood config --model gpt-4o-mini                    # default
```

Or use environment variables:

```bash
export MOOD_API_KEY=sk-your-key
export MOOD_API_BASE_URL=https://api.openai.com/v1
export MOOD_MODEL=gpt-4o-mini
```

## Usage

### Write a journal entry

```bash
# Interactive mode (press Enter twice to save)
mood write

# Inline
mood write -m "Had a productive day at work, feeling accomplished"

# Piped
echo "Feeling overwhelmed with deadlines" | mood write
```

### Analyze entries

Send unanalyzed entries to the LLM for mood tagging:

```bash
mood analyze
```

Output:
```
🔍 Analyzing 3 unanalyzed entries...

  Entry #1... 😊 [0.75] happy, productive, accomplished
  Entry #2... 😟 [-0.40] stressed, overwhelmed, work-pressure
  Entry #3... 🙂 [0.30] hopeful, reflective

✅ Done: 3 analyzed
```

### View history

```bash
mood history          # last 10 entries
mood history -n 20    # last 20
mood history --all    # everything
```

### Summarize trends

```bash
mood summarize        # stats + AI insight
mood summarize -s     # stats only (no LLM call)
```

### View/update config

```bash
mood config --show
```

## Data Storage

- Config: `~/.mood/config.json`
- Database: `~/.mood/mood.db` (SQLite)

## How It Works

1. **Write** saves entries to SQLite with no analysis (fast, offline)
2. **Analyze** sends unanalyzed entries to an OpenAI-compatible LLM
3. The LLM returns mood tags (e.g., `happy`, `anxious`) and a score (-1.0 to 1.0)
4. **Summarize** aggregates trends and optionally generates an AI narrative

## Development

```bash
npm install
npm run build
npm test
npm run dev -- write -m "test entry"
```

## License

MIT
