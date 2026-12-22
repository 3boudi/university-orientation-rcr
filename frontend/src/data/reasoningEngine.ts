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
  return {
    classical,
    defaultLogic,
    hasDifference: classical.combo !== defaultLogic.combo,
  };
}
