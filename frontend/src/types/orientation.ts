export type SpecialtyCode = 'AI' | 'SE' | 'CS';

export type SpecialtiesMap = Record<SpecialtyCode, string>;

export interface CriteriaCatalog {
  academic_results: string[];
  skills: string[];
  interests: string[];
}

export type AccessConditionsMap = Record<SpecialtyCode, Record<string, number>>;

export interface RawStudentProfile {
  grades: (number | null)[];
  skills: (number | null)[];
  interests: (number | null)[];
}

export type RawProfilesMap = Record<string, RawStudentProfile>;

export interface StudentFacts {
  Algorithms: number | null;
  Programming: number | null;
  Mathematics: number | null;
  AlgorithmicSkill: number | null;
  ProgrammingSkill: number | null;
  NetworkSkill: number | null;
  AnalyticalSkill: number | null;
  InterestAI: number | null;
  InterestSE: number | null;
  InterestCS: number | null;
}

export type FactKey = keyof StudentFacts;

export interface AccessConditionCheck {
  criterion: FactKey;
  actual: number | null;
  required: number;
  met: boolean | null;
}

export interface SpecialtyAccessResult {
  code: SpecialtyCode;
  name: string;
  accessible: boolean | null;
  checks: AccessConditionCheck[];
}

export interface BaseRule {
  id: string;
  formula: string;
  category: 'access' | 'recommendation';
  specialty: SpecialtyCode;
}

export type WorkspaceView = 'students' | 'knowledge';
