import { loadConfig } from './config.js';
import type { LLMAnalysis, MoodConfig } from './types.js';

const ANALYSIS_SYSTEM_PROMPT = `You are a mood analysis assistant. Given a journal entry, analyze the emotional content and respond with ONLY valid JSON in this exact format:
{
  "tags": ["tag1", "tag2", "tag3"],
  "mood_score": 0.5
}

Rules:
- tags: 2-5 lowercase emotion/theme tags (e.g., "happy", "anxious", "grateful", "work-stress", "hopeful")
- mood_score: a float from -1.0 (very negative) to 1.0 (very positive), where 0 is neutral
- Respond with ONLY the JSON object, no markdown, no explanation`;

const SUMMARY_SYSTEM_PROMPT = `You are a mood journal analyst. Given a set of journal entries with their mood tags and scores, provide a brief, empathetic summary of mood trends and patterns. Be supportive and insightful. Keep it to 2-3 short paragraphs.`;

export async function analyzeEntry(
  text: string,
  config?: MoodConfig
): Promise<LLMAnalysis> {
  const cfg = config ?? loadConfig();
  const response = await callLLM(cfg, ANALYSIS_SYSTEM_PROMPT, text);

  try {
    const cleaned = response.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned) as LLMAnalysis;

    if (!Array.isArray(parsed.tags) || typeof parsed.mood_score !== 'number') {
      throw new Error('Invalid response structure');
    }

    parsed.mood_score = Math.max(-1, Math.min(1, parsed.mood_score));
    parsed.tags = parsed.tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean);

    return parsed;
  } catch (e) {
    throw new Error(`Failed to parse LLM response: ${response}`);
  }
}

export async function generateSummary(
  entriesText: string,
  config?: MoodConfig
): Promise<string> {
  const cfg = config ?? loadConfig();
  return callLLM(cfg, SUMMARY_SYSTEM_PROMPT, entriesText);
}

async function callLLM(
  config: MoodConfig,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  if (!config.apiKey) {
    throw new Error(
      'No API key configured. Set MOOD_API_KEY env var or run: mood config --api-key <key>'
    );
  }

  const url = `${config.apiBaseUrl.replace(/\/+$/, '')}/chat/completions`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.3,
      max_tokens: 500,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LLM API error (${res.status}): ${body}`);
  }

  const data = (await res.json()) as any;
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error('No content in LLM response');
  }

  return content.trim();
}
