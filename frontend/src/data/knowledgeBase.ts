import specialtiesRaw from '@data/specialties.json';
import criteriaRaw from '@data/criteria.json';
import accessConditionsRaw from '@data/access_conditions.json';
import profilesRaw from '@data/profiles.json';
import type {
  AccessConditionCheck,
  AccessConditionsMap,
  CriteriaCatalog,
  FactKey,
  RawProfilesMap,
  RawStudentProfile,
  SpecialtiesMap,
  SpecialtyAccessResult,
  SpecialtyCode,
  StudentFacts,
} from '../types/orientation';

export const SPECIALTIES = specialtiesRaw as SpecialtiesMap;
export const CRITERIA = criteriaRaw as CriteriaCatalog;
export const ACCESS_CONDITIONS = accessConditionsRaw as AccessConditionsMap;
export const RAW_PROFILES = profilesRaw as RawProfilesMap;

export const SPECIALTY_CODES: SpecialtyCode[] = ['AI', 'SE', 'CS'];

/**
 * Mirrors build_facts() in root main.py.
 */
export function buildStudentFacts(profile: RawStudentProfile): StudentFacts {
  return {
    Algorithms: profile.grades[0],
    Programming: profile.grades[1],
    Mathematics: profile.grades[2],
    AlgorithmicSkill: profile.skills[0],
    ProgrammingSkill: profile.skills[1],
    NetworkSkill: profile.skills[2],
    AnalyticalSkill: profile.skills[3],
    InterestAI: profile.interests[0],
    InterestSE: profile.interests[1],
    InterestCS: profile.interests[2],
  };
}

export function buildAllFacts(profiles: RawProfilesMap = RAW_PROFILES): Record<string, StudentFacts> {
  const result: Record<string, StudentFacts> = {};
  for (const [name, profile] of Object.entries(profiles)) {
    result[name] = buildStudentFacts(profile);
  }
  return result;
}

/**
 * Evaluates minimum admission conditions from data/access_conditions.json.
 */
export function evaluateAccessConditions(facts: StudentFacts): SpecialtyAccessResult[] {
  return SPECIALTY_CODES.map((code) => {
    const thresholds = ACCESS_CONDITIONS[code];
    const checks: AccessConditionCheck[] = Object.entries(thresholds).map(([criterion, required]) => {
      const key = criterion as FactKey;
      const actual = facts[key];
      return {
        criterion: key,
        actual,
        required,
        met: actual === null ? null : actual >= required,
      };
    });
    const accessible = checks.every((check) => check.met === true)
      ? true
      : checks.some((check) => check.met === false)
        ? false
        : null;
    return {
      code,
      name: SPECIALTIES[code],
      accessible,
      checks,
    };
  });
}

export function computeAcademicAverage(facts: StudentFacts): number | null {
  const { Algorithms, Programming, Mathematics } = facts;
  if (Algorithms === null || Programming === null || Mathematics === null) return null;
  return Number(((Algorithms + Programming + Mathematics) / 3).toFixed(1));
}
