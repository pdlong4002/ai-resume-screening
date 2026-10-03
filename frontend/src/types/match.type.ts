export interface ScoreBreakdown {
  skill?: number | null;
  semantic?: number | null;
  experience?: number | null;
  education?: number | null;
}

export interface PartialMatch {
  jdSkill: string;
  candidateSkill: string;
}

export interface MatchExplanation {
  summary: string;
  suggestions: string[];
}

export interface MatchResponse {
  id: number;
  resumeId: number;
  resumeFilename: string;
  jdId: number;
  jdTitle: string;
  score: number;
  breakdown?: ScoreBreakdown;
  explanation?: MatchExplanation;
  matchedSkills: string[];
  partialSkills: PartialMatch[];
  missingSkills: string[];
  weightsUsed?: Record<string, number>;
  formulaVersion: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MatchRequest {
  resumeId: number;
  jdId: number;
}
