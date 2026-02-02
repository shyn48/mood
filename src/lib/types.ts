export interface Entry {
  id: number;
  text: string;
  created_at: string;
  tags: string[] | null;
  mood_score: number | null;
  analyzed_at: string | null;
}

export interface MoodConfig {
  apiBaseUrl: string;
  apiKey: string;
  model: string;
}

export interface LLMAnalysis {
  tags: string[];
  mood_score: number;
}

export interface MoodSummary {
  totalEntries: number;
  analyzedEntries: number;
  averageMoodScore: number | null;
  topTags: { tag: string; count: number }[];
  moodTrend: 'improving' | 'declining' | 'stable' | 'insufficient_data';
  periodStart: string;
  periodEnd: string;
}
