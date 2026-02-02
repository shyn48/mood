import { describe, it, expect } from 'vitest';

describe('LLM response parsing', () => {
  function parseAnalysis(response: string) {
    const cleaned = response.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed.tags) || typeof parsed.mood_score !== 'number') {
      throw new Error('Invalid response structure');
    }

    parsed.mood_score = Math.max(-1, Math.min(1, parsed.mood_score));
    parsed.tags = parsed.tags.map((t: string) => String(t).toLowerCase().trim()).filter(Boolean);

    return parsed;
  }

  it('should parse a clean JSON response', () => {
    const response = '{"tags": ["happy", "grateful"], "mood_score": 0.8}';
    const result = parseAnalysis(response);
    expect(result.tags).toEqual(['happy', 'grateful']);
    expect(result.mood_score).toBe(0.8);
  });

  it('should parse a response with markdown code fences', () => {
    const response = '```json\n{"tags": ["sad"], "mood_score": -0.5}\n```';
    const result = parseAnalysis(response);
    expect(result.tags).toEqual(['sad']);
    expect(result.mood_score).toBe(-0.5);
  });

  it('should clamp mood_score to [-1, 1]', () => {
    const response = '{"tags": ["extreme"], "mood_score": 2.5}';
    const result = parseAnalysis(response);
    expect(result.mood_score).toBe(1);
  });

  it('should lowercase tags', () => {
    const response = '{"tags": ["HAPPY", "Excited"], "mood_score": 0.7}';
    const result = parseAnalysis(response);
    expect(result.tags).toEqual(['happy', 'excited']);
  });

  it('should reject invalid structure', () => {
    expect(() => parseAnalysis('{"foo": "bar"}')).toThrow('Invalid response structure');
  });
});
