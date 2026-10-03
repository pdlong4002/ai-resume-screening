export interface SkillItem {
  id: number;
  canonicalName: string;
  category?: string;
  type?: 'REQUIRED' | 'PREFERRED';
}

export interface JdResponse {
  id: number;
  ownerId?: number;
  title: string;
  rawText: string;
  minYears?: number;
  educationLevel?: string;
  requiredSkills: SkillItem[];
  preferredSkills: SkillItem[];
  responsibilities?: string[];
  location?: string;
  workMode?: string;
  createdAt: string;
}

export interface JdSampleResponse {
  id: number;
  title: string;
  rawText?: string;
  summary?: string;
  minYears?: number;
  educationLevel?: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  parsedData?: {
    title?: string;
    requiredSkills?: string[];
    preferredSkills?: string[];
    minYearsExperience?: number;
    educationLevel?: string;
    responsibilities?: string[];
    location?: string;
    workMode?: string;
  };
}

export interface JdCreateRequest {
  text?: string;
  sampleId?: number;
  title?: string;
}
