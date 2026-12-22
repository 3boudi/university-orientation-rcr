import { SPECIALTIES, SPECIALTY_CODES } from './knowledgeBase';
import type {
  ClassicalEvaluation,
  ClassicalJustification,
  ClassicalRule,
  DefaultEvaluation,
  DefaultRule,
  DefaultTraceStep,
  FactKey,
  FiredClassicalStep,
  FiredFuzzyRule,
  FuzzyEvaluation,
  FuzzyRule,
  FuzzySetSpec,
  FuzzySpecialtyResult,
  FuzzyTerm,
  FuzzyVar,
  RuleCondition,
  SpecialtyCode,
  SpecialtyOutcome,
  StudentEvaluation,
  StudentFacts,
} from '../types/orientation';

/**
 * Mirrors DOMAIN_CRITERIA in root rules.py:
 * (Interest, Domain Grade, Domain Skill)
 */
export const DOMAIN_CRITERIA: Record<SpecialtyCode, readonly [FactKey, FactKey, FactKey]> = {
  AI: ['InterestAI', 'Mathematics', 'AlgorithmicSkill'],
  SE: ['InterestSE', 'Programming', 'ProgrammingSkill'],
  CS: ['InterestCS', 'Algorithms', 'NetworkSkill'],
};

/**
 * Mirrors RULES in root rules.py:
 * 1. Access (R1-R3)
 * 2. Explicit Non-Access (R4-R9)
 * 3. Pairwise Dominance Beats(X, Y) (B_X_Y_1..4)
 * 4. Recommendations (R10-R12)
 */
function buildClassicalRules(): ClassicalRule[] {
  const rules: ClassicalRule[] = [
    // 1. Access (R1 - R3)
    { id: 'R1', if: [['Algorithms', '>=', 10], ['Mathematics', '>=', 10]], then: 'Accessible AI', category: 'access', specialty: 'AI' },
    { id: 'R2', if: [['Algorithms', '>=', 10], ['Programming', '>=', 10]], then: 'Accessible SE', category: 'access', specialty: 'SE' },
    { id: 'R3', if: [['Algorithms', '>=', 10], ['NetworkSkill', '>=', 8]], then: 'Accessible CS', category: 'access', specialty: 'CS' },

    // 2. Explicit Non-Access (R4 - R9)
    { id: 'R4', if: [['Algorithms', '<', 10]], then: 'Not accessible AI', category: 'non_access', specialty: 'AI' },
    { id: 'R5', if: [['Mathematics', '<', 10]], then: 'Not accessible AI', category: 'non_access', specialty: 'AI' },
    { id: 'R6', if: [['Algorithms', '<', 10]], then: 'Not accessible SE', category: 'non_access', specialty: 'SE' },
    { id: 'R7', if: [['Programming', '<', 10]], then: 'Not accessible SE', category: 'non_access', specialty: 'SE' },
    { id: 'R8', if: [['Algorithms', '<', 10]], then: 'Not accessible CS', category: 'non_access', specialty: 'CS' },
    { id: 'R9', if: [['NetworkSkill', '<', 8]], then: 'Not accessible CS', category: 'non_access', specialty: 'CS' },
  ];

  // 3. Pairwise Dominance Beats(X, Y)
  for (const x of SPECIALTY_CODES) {
    const [ix, gx, sx] = DOMAIN_CRITERIA[x];
    for (const y of SPECIALTY_CODES) {
      if (x === y) continue;
      const [iy, gy, sy] = DOMAIN_CRITERIA[y];
      rules.push(
        { id: `B_${x}_${y}_1`, if: [`Accessible ${x}`, `Not accessible ${y}`], then: `Beats(${x}, ${y})`, category: 'dominance', specialty: x },
        { id: `B_${x}_${y}_2`, if: [`Accessible ${x}`, [ix, '>', iy]], then: `Beats(${x}, ${y})`, category: 'dominance', specialty: x },
        { id: `B_${x}_${y}_3`, if: [`Accessible ${x}`, [ix, '==', iy], [gx, '>', gy]], then: `Beats(${x}, ${y})`, category: 'dominance', specialty: x },
        { id: `B_${x}_${y}_4`, if: [`Accessible ${x}`, [ix, '==', iy], [gx, '==', gy], [sx, '>', sy]], then: `Beats(${x}, ${y})`, category: 'dominance', specialty: x },
      );
    }
  }

  // 4. Recommendations (R10 - R12)
  rules.push(
    { id: 'R10', if: ['Accessible AI', 'Beats(AI, SE)', 'Beats(AI, CS)'], then: 'Recommended AI', category: 'recommendation', specialty: 'AI' },
    { id: 'R11', if: ['Accessible SE', 'Beats(SE, AI)', 'Beats(SE, CS)'], then: 'Recommended SE', category: 'recommendation', specialty: 'SE' },
    { id: 'R12', if: ['Accessible CS', 'Beats(CS, AI)', 'Beats(CS, SE)'], then: 'Recommended CS', category: 'recommendation', specialty: 'CS' },
  );

  return rules;
}

export const CLASSICAL_RULES: readonly ClassicalRule[] = buildClassicalRules();

const ACCESS_RULES_BY_CODE = Object.fromEntries(
  CLASSICAL_RULES.filter((r) => r.category === 'access').map((r) => [r.specialty, r]),
) as Record<SpecialtyCode, ClassicalRule>;

const RECOMMEND_RULES_BY_CODE = Object.fromEntries(
  CLASSICAL_RULES.filter((r) => r.category === 'recommendation').map((r) => [r.specialty, r]),
) as Record<SpecialtyCode, ClassicalRule>;

/**
 * Mirrors DEFAULT_RULES in root rules.py (Pure Reiter defaults α : M(β) / γ).
 */
export const DEFAULT_RULES: readonly DefaultRule[] = [
  {
    id: 'D1',
    if: [['Programming', '>=', 10], ['Mathematics', '>=', 10]],
    then: 'PassAlgorithms',
    unless: [['Algorithms', '<', 10]],
    category: 'access',
    specialty: 'ALL',
  },
  {
    id: 'D2',
    if: ['PassAlgorithms'],
    then: 'Accessible AI',
    unless: ['Not accessible AI'],
    category: 'access',
    specialty: 'AI',
  },
  {
    id: 'D3',
    if: ['PassAlgorithms'],
    then: 'Accessible SE',
    unless: ['Not accessible SE'],
    category: 'access',
    specialty: 'SE',
  },
  {
    id: 'D4',
    if: ['PassAlgorithms'],
    then: 'Accessible CS',
    unless: ['Not accessible CS'],
    category: 'access',
    specialty: 'CS',
  },
  {
    id: 'D5',
    if: [['InterestAI', '>=', 10]],
    then: 'Recommended AI',
    unless: ['Not accessible AI', ['InterestSE', '>=', 'InterestAI'], ['InterestCS', '>=', 'InterestAI']],
    category: 'recommendation',
    specialty: 'AI',
  },
  {
    id: 'D6',
    if: [['InterestSE', '>=', 10]],
    then: 'Recommended SE',
    unless: ['Not accessible SE', ['InterestAI', '>=', 'InterestSE'], ['InterestCS', '>=', 'InterestSE']],
    category: 'recommendation',
    specialty: 'SE',
  },
  {
    id: 'D7',
    if: [['InterestCS', '>=', 10]],
    then: 'Recommended CS',
    unless: ['Not accessible CS', ['InterestAI', '>=', 'InterestCS'], ['InterestSE', '>=', 'InterestCS']],
    category: 'recommendation',
    specialty: 'CS',
  },
];

export function formatCondition(condition: RuleCondition): string {
  if (typeof condition === 'string') return condition;
  const [left, op, right] = condition;
  return `${left} ${op} ${right}`;
}

function fmtVal(value: number | null): string {
  return value === null ? '?' : `${Number(value.toFixed(2))}`;
}

export function isConditionTrue(condition: RuleCondition, facts: StudentFacts, derived: Set<string>): boolean {
  if (typeof condition === 'string') {
    return derived.has(condition);
  }
  const [left, op, right] = condition;
  const a = facts[left];
  const b = typeof right === 'string' ? facts[right] : right;
  if (a === null || b === null) return false;
  if (op === '>=') return a >= b;
  if (op === '<') return a < b;
  if (op === '>') return a > b;
  if (op === '==') return a === b;
  return false;
}

export function explainCondition(condition: RuleCondition, facts: StudentFacts, derived: Set<string>): string {
  if (typeof condition === 'string') {
    return derived.has(condition) ? `${condition} [OK]` : `${condition} (not derived) [X]`;
  }
  const [left, op, right] = condition;
  const a = facts[left];
  const b = typeof right === 'string' ? facts[right] : right;
  const rightStr = typeof right === 'string' ? `${right}(${fmtVal(b)})` : fmtVal(b);
  const ok = isConditionTrue(condition, facts, derived);
  const tag = ok ? '[OK]' : a === null || b === null ? '[X missing]' : '[X]';
  return `${left}(${fmtVal(a)}) ${op} ${rightStr} ${tag}`;
}

function deriveOutcome(code: SpecialtyCode, derived: Set<string>): SpecialtyOutcome {
  if (derived.has(`Recommended ${code}`)) {
    return { code, name: SPECIALTIES[code], letter: 'R', label: 'Recommended' };
  }
  if (derived.has(`Accessible ${code}`)) {
    return { code, name: SPECIALTIES[code], letter: 'A', label: 'Accessible' };
  }
  if (derived.has(`Not accessible ${code}`)) {
    return { code, name: SPECIALTIES[code], letter: 'N', label: 'Not accessible' };
  }
  return { code, name: SPECIALTIES[code], letter: '?', label: 'Unknown' };
}

/**
 * Mirrors forward_chaining() in root main.py (monotonic classical forward chaining).
 */
export function runClassicalForwardChaining(facts: StudentFacts): ClassicalEvaluation {
  const derived = new Set<string>();
  const firedRules: ClassicalRule[] = [];
  let newFact = true;

  while (newFact) {
    newFact = false;
    for (const rule of CLASSICAL_RULES) {
      if (derived.has(rule.then)) continue;
      if (rule.if.every((c) => isConditionTrue(c, facts, derived))) {
        derived.add(rule.then);
        firedRules.push(rule);
        newFact = true;
      }
    }
  }

  const fired: FiredClassicalStep[] = firedRules.map((rule) => ({
    rule,
    explainedPremises: rule.if.map((c) => explainCondition(c, facts, derived)),
  }));

  const outcomes = SPECIALTY_CODES.map((code) => deriveOutcome(code, derived));
  const combo = outcomes.map((o) => o.letter).join(' ');

  const justifications: ClassicalJustification[] = [];
  for (const code of SPECIALTY_CODES) {
    if (derived.has(`Recommended ${code}`)) continue;
    const rule = derived.has(`Accessible ${code}`) ? RECOMMEND_RULES_BY_CODE[code] : ACCESS_RULES_BY_CODE[code];
    const failedPremises = rule.if
      .filter((c) => !isConditionTrue(c, facts, derived))
      .map((c) => explainCondition(c, facts, derived));
    justifications.push({ code, ruleId: rule.id, failedPremises });
  }

  return { derived, fired, outcomes, combo, justifications };
}

/**
 * Mirrors default_reasoning() in root main.py (Pure Reiter W + D).
 */
export function runDefaultReasoning(facts: StudentFacts): DefaultEvaluation {
  const derived = new Set<string>();

  if (isConditionTrue(['Algorithms', '>=', 10], facts, derived)) {
    derived.add('PassAlgorithms');
  }

  const hardFailures: [SpecialtyCode, readonly RuleCondition[]][] = [
    ['AI', [['Algorithms', '<', 10], ['Mathematics', '<', 10]]],
    ['SE', [['Algorithms', '<', 10], ['Programming', '<', 10]]],
    ['CS', [['Algorithms', '<', 10], ['NetworkSkill', '<', 8]]],
  ];
  for (const [code, conds] of hardFailures) {
    if (conds.some((c) => isConditionTrue(c, facts, derived))) {
      derived.add(`Not accessible ${code}`);
    }
  }

  const rawTrace: { rule: DefaultRule; contrary: RuleCondition[] }[] = [];
  for (const rule of DEFAULT_RULES) {
    if (derived.has(rule.then) || !rule.if.every((c) => isConditionTrue(c, facts, derived))) {
      continue;
    }
    const contrary = rule.unless.filter((c) => isConditionTrue(c, facts, derived));
    if (contrary.length === 0) {
      derived.add(rule.then);
    }
    rawTrace.push({ rule, contrary });
  }

  const trace: DefaultTraceStep[] = rawTrace.map(({ rule, contrary }) => ({
    rule,
    explainedPremises: rule.if.map((c) => explainCondition(c, facts, derived)),
    contrary: contrary.map((c) => explainCondition(c, facts, derived)),
    revised: contrary.length > 0,
  }));

  const outcomes = SPECIALTY_CODES.map((code) => deriveOutcome(code, derived));
  const combo = outcomes.map((o) => o.letter).join(' ');
  const revisionIds = trace.filter((step) => step.revised).map((step) => step.rule.id);

  return { derived, trace, outcomes, combo, revisionIds };
}

export function evaluateStudent(facts: StudentFacts): StudentEvaluation {
  const classical = runClassicalForwardChaining(facts);
  const defaultLogic = runDefaultReasoning(facts);
  const fuzzy = runFuzzyReasoning(facts);
  return {
    classical,
    defaultLogic,
    fuzzy,
    hasDifference: classical.combo !== defaultLogic.combo,
  };
}

// ---------- Fuzzy Logic (Mamdani: Fuzzification -> MIN/MAX -> Centroid) ----------
export const FUZZY_TERMS: readonly FuzzyTerm[] = ['Faible', 'Moyen', 'Élevé'];

export const FUZZY_INPUTS: Record<SpecialtyCode, { academic: readonly FactKey[]; skills: readonly FactKey[]; interest: FactKey }> = {
  AI: { academic: ['Algorithms', 'Mathematics'], skills: ['AlgorithmicSkill', 'AnalyticalSkill'], interest: 'InterestAI' },
  SE: { academic: ['Algorithms', 'Programming'], skills: ['ProgrammingSkill', 'AlgorithmicSkill'], interest: 'InterestSE' },
  CS: { academic: ['Algorithms'], skills: ['NetworkSkill', 'AnalyticalSkill'], interest: 'InterestCS' },
};

export const FUZZY_INPUT_SETS: Record<FuzzyTerm, FuzzySetSpec> = {
  Faible: ['trap_low', 6, 11],
  Moyen: ['tri', 6, 11, 16],
  Élevé: ['trap_high', 11, 16],
};

export const FUZZY_OUTPUT_SETS: Record<FuzzyTerm, FuzzySetSpec> = {
  Faible: ['trap_low', 20, 45],
  Moyen: ['tri', 25, 50, 75],
  Élevé: ['trap_high', 55, 85],
};

export const FUZZY_RULES: readonly FuzzyRule[] = [
  // Core 6 rules (TP_RCR_Logique_Floue_Application.md)
  { id: 'F1',  if: [['Academic', 'Élevé'],  ['Skills', 'Élevé'],  ['Interest', 'Élevé']],  then: 'Élevé',  group: 'core' },
  { id: 'F2',  if: [['Academic', 'Élevé'],  ['Skills', 'Moyen'],  ['Interest', 'Élevé']],  then: 'Élevé',  group: 'core' },
  { id: 'F3',  if: [['Academic', 'Moyen'],  ['Skills', 'Moyen'],  ['Interest', 'Moyen']],  then: 'Moyen',  group: 'core' },
  { id: 'F4',  if: [['Academic', 'Faible'], ['Skills', 'Faible']],                         then: 'Faible', group: 'core' },
  { id: 'F5',  if: [['Academic', 'Élevé'],  ['Interest', 'Faible']],                       then: 'Moyen',  group: 'core' },
  { id: 'F6',  if: [['Academic', 'Faible'], ['Skills', 'Élevé'],  ['Interest', 'Élevé']],  then: 'Moyen',  group: 'core' },
  // Coverage rules (0 dead zones on [0, 20]^3)
  { id: 'F7',  if: [['Academic', 'Élevé'],  ['Skills', 'Élevé'],  ['Interest', 'Moyen']],  then: 'Élevé',  group: 'coverage' },
  { id: 'F8',  if: [['Academic', 'Élevé'],  ['Skills', 'Moyen'],  ['Interest', 'Moyen']],  then: 'Moyen',  group: 'coverage' },
  { id: 'F9',  if: [['Academic', 'Élevé'],  ['Skills', 'Faible'], ['Interest', 'Élevé']],  then: 'Moyen',  group: 'coverage' },
  { id: 'F10', if: [['Academic', 'Élevé'],  ['Skills', 'Faible'], ['Interest', 'Moyen']],  then: 'Moyen',  group: 'coverage' },
  { id: 'F11', if: [['Academic', 'Moyen'],  ['Skills', 'Élevé'],  ['Interest', 'Élevé']],  then: 'Élevé',  group: 'coverage' },
  { id: 'F12', if: [['Academic', 'Moyen'],  ['Interest', 'Élevé']],                        then: 'Moyen',  group: 'coverage' },
  { id: 'F13', if: [['Academic', 'Moyen'],  ['Interest', 'Faible']],                       then: 'Faible', group: 'coverage' },
  { id: 'F14', if: [['Academic', 'Moyen'],  ['Skills', 'Faible'], ['Interest', 'Moyen']],  then: 'Faible', group: 'coverage' },
  { id: 'F15', if: [['Academic', 'Moyen'],  ['Skills', 'Élevé'],  ['Interest', 'Moyen']],  then: 'Moyen',  group: 'coverage' },
  { id: 'F16', if: [['Academic', 'Faible'], ['Interest', 'Faible']],                       then: 'Faible', group: 'coverage' },
  { id: 'F17', if: [['Academic', 'Faible'], ['Skills', 'Moyen'],  ['Interest', 'Moyen']],  then: 'Faible', group: 'coverage' },
  { id: 'F18', if: [['Academic', 'Faible'], ['Skills', 'Moyen'],  ['Interest', 'Élevé']],  then: 'Moyen',  group: 'coverage' },
  { id: 'F19', if: [['Academic', 'Faible'], ['Skills', 'Élevé'],  ['Interest', 'Moyen']],  then: 'Moyen',  group: 'coverage' },
];

export function membership(x: number, spec: FuzzySetSpec): number {
  if (spec[0] === 'trap_low') {
    const [, a, b] = spec;
    return x <= a ? 1 : x >= b ? 0 : (b - x) / (b - a);
  }
  if (spec[0] === 'trap_high') {
    const [, a, b] = spec;
    return x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  }
  const [, a, b, c] = spec;
  if (x <= a || x >= c) return 0;
  if (x === b) return 1;
  return x < b ? (x - a) / (b - a) : (c - x) / (c - b);
}

function avgKnown(values: (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null);
  return known.length > 0 ? known.reduce((s, v) => s + v, 0) / known.length : null;
}

export function runFuzzyReasoning(facts: StudentFacts): FuzzyEvaluation {
  const rawResults: FuzzySpecialtyResult[] = SPECIALTY_CODES.map((code) => {
    const spec = FUZZY_INPUTS[code];
    const acad = avgKnown(spec.academic.map((k) => facts[k]));
    const skills = avgKnown(spec.skills.map((k) => facts[k]));
    const interest = facts[spec.interest];

    if (acad === null || skills === null || interest === null) {
      return {
        code,
        name: SPECIALTIES[code],
        score: null,
        rank: null,
        inputs: { Academic: acad, Skills: skills, Interest: interest },
        mu: null,
        fired: [],
        aggregatedCurve: [],
      };
    }

    const round2 = (n: number) => Number(n.toFixed(2));
    const vals: Record<FuzzyVar, number> = { Academic: acad, Skills: skills, Interest: interest };
    const mu = {} as Record<FuzzyVar, Record<FuzzyTerm, number>>;
    for (const v of ['Academic', 'Skills', 'Interest'] as FuzzyVar[]) {
      mu[v] = {
        Faible: membership(vals[v], FUZZY_INPUT_SETS.Faible),
        Moyen: membership(vals[v], FUZZY_INPUT_SETS.Moyen),
        Élevé: membership(vals[v], FUZZY_INPUT_SETS.Élevé),
      };
    }

    const agg: Record<FuzzyTerm, number> = { Faible: 0, Moyen: 0, Élevé: 0 };
    const fired: FiredFuzzyRule[] = [];
    for (const rule of FUZZY_RULES) {
      const alpha = Math.min(...rule.if.map(([v, t]) => mu[v][t]));
      if (alpha > 0) {
        fired.push({ id: rule.id, conditions: rule.if, alpha, then: rule.then });
        if (alpha > agg[rule.then]) agg[rule.then] = alpha;
      }
    }

    const aggregatedCurve: number[] = [];
    let num = 0;
    let den = 0;
    for (let z = 0; z <= 100; z += 1) {
      const m = Math.max(
        ...FUZZY_TERMS.map((t) => Math.min(agg[t], membership(z, FUZZY_OUTPUT_SETS[t]))),
      );
      aggregatedCurve.push(m);
      num += z * m;
      den += m;
    }

    const score = den > 0 ? Number((num / den).toFixed(1)) : null;

    return {
      code,
      name: SPECIALTIES[code],
      score,
      rank: null,
      inputs: { Academic: round2(acad), Skills: round2(skills), Interest: round2(interest) },
      mu,
      fired,
      aggregatedCurve,
    };
  });

  const ranked = [...rawResults].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  let rankIdx = 1;
  for (const r of ranked) {
    if (r.score !== null) {
      r.rank = rankIdx++;
    }
  }

  const bySpecialty = Object.fromEntries(rawResults.map((r) => [r.code, r])) as Record<SpecialtyCode, FuzzySpecialtyResult>;

  const scored = ranked.filter((r) => r.score !== null);
  let topLabel = 'N/A';
  if (scored.length > 0) {
    const maxScore = scored[0].score!;
    const leaders = scored.filter((r) => r.score === maxScore);
    topLabel = leaders.length > 1
      ? `Tie ${maxScore.toFixed(1)}%`
      : `${leaders[0].code} ${maxScore.toFixed(1)}%`;
  }

  return { bySpecialty, ranked, topLabel };
}
