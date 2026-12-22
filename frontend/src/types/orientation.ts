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

export type CompareOp = '>=' | '<' | '>' | '==';

export type ComparisonCondition = readonly [FactKey, CompareOp, number | FactKey];

export type RuleCondition = string | ComparisonCondition;

export type ClassicalRuleCategory = 'access' | 'non_access' | 'dominance' | 'recommendation';

export interface ClassicalRule {
  id: string;
  if: readonly RuleCondition[];
  then: string;
  category: ClassicalRuleCategory;
  specialty: SpecialtyCode;
}

export type DefaultRuleCategory = 'access' | 'recommendation';

export interface DefaultRule {
  id: string;
  if: readonly RuleCondition[];
  then: string;
  unless: readonly RuleCondition[];
  category: DefaultRuleCategory;
  specialty: SpecialtyCode | 'ALL';
}

export type SpecialtyStatusLetter = 'R' | 'A' | 'N' | '?';

export interface SpecialtyOutcome {
  code: SpecialtyCode;
  name: string;
  letter: SpecialtyStatusLetter;
  label: 'Recommended' | 'Accessible' | 'Not accessible' | 'Unknown';
}

export interface FiredClassicalStep {
  rule: ClassicalRule;
  explainedPremises: string[];
}

export interface ClassicalJustification {
  code: SpecialtyCode;
  ruleId: string;
  failedPremises: string[];
}

export interface ClassicalEvaluation {
  derived: Set<string>;
  fired: FiredClassicalStep[];
  outcomes: SpecialtyOutcome[];
  combo: string;
  justifications: ClassicalJustification[];
}

export interface DefaultTraceStep {
  rule: DefaultRule;
  explainedPremises: string[];
  contrary: string[];
  revised: boolean;
}

export interface DefaultEvaluation {
  derived: Set<string>;
  trace: DefaultTraceStep[];
  outcomes: SpecialtyOutcome[];
  combo: string;
  revisionIds: string[];
}

export type FuzzyTerm = 'Faible' | 'Moyen' | 'Élevé';

export type FuzzyVar = 'Academic' | 'Skills' | 'Interest';

export type FuzzySetSpec =
  | readonly ['trap_low', number, number]
  | readonly ['trap_high', number, number]
  | readonly ['tri', number, number, number];

export interface FuzzyRule {
  id: string;
  if: readonly (readonly [FuzzyVar, FuzzyTerm])[];
  then: FuzzyTerm;
  group: 'core' | 'coverage';
}

export interface FiredFuzzyRule {
  id: string;
  conditions: readonly (readonly [FuzzyVar, FuzzyTerm])[];
  alpha: number;
  then: FuzzyTerm;
}

export interface FuzzySpecialtyResult {
  code: SpecialtyCode;
  name: string;
  score: number | null;
  rank: number | null;
  inputs: Record<FuzzyVar, number | null>;
  mu: Record<FuzzyVar, Record<FuzzyTerm, number>> | null;
  fired: FiredFuzzyRule[];
  aggregatedCurve: number[];
}

export interface FuzzyEvaluation {
  bySpecialty: Record<SpecialtyCode, FuzzySpecialtyResult>;
  ranked: FuzzySpecialtyResult[];
  topLabel: string;
}

export interface StudentEvaluation {
  classical: ClassicalEvaluation;
  defaultLogic: DefaultEvaluation;
  fuzzy: FuzzyEvaluation;
  hasDifference: boolean;
}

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

export type WorkspaceView = 'students' | 'comparison' | 'knowledge';
