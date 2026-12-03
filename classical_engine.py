"""Forward-chaining engine for the project's classical orientation rules."""

from __future__ import annotations

import argparse
import math
import re
from dataclasses import dataclass
from typing import Literal, Mapping

from rules import RULES

FACT_KEYS = (
    "Algorithms",
    "Programming",
    "Mathematics",
    "AlgorithmicSkill",
    "ProgrammingSkill",
    "NetworkSkill",
    "AnalyticalSkill",
    "InterestAI",
    "InterestSE",
    "InterestCS",
)
SPECIALTY_CODES = ("AI", "SE", "CS")

TruthValue = Literal["true", "false", "unknown"]
AccessStatus = Literal["accessible", "not_accessible", "unknown"]
RecommendationStatus = Literal["recommended", "not_derived", "unknown"]
Score = int | float

_COMPARISON = re.compile(
    r"^([A-Za-z][A-Za-z0-9_]*)\s*(>=|<=|==|!=|>|<)\s*(-?\d+(?:\.\d+)?)$"
)


@dataclass(frozen=True)
class CompiledRule:
    rule_id: str
    premises: tuple[str, ...]
    conclusion: str


@dataclass(frozen=True)
class RuleTrace:
    rule_id: str
    premises: tuple[str, ...]
    conclusion: str


@dataclass(frozen=True)
class SpecialtyAssessment:
    code: str
    access_status: AccessStatus
    recommendation_status: RecommendationStatus
    access_rule_ids: tuple[str, ...]
    access_failures: tuple[str, ...]
    access_unknowns: tuple[str, ...]
    recommendation_rule_id: str
    recommendation_failures: tuple[str, ...]
    recommendation_unknowns: tuple[str, ...]


@dataclass(frozen=True)
class ClassicalAssessment:
    known_facts: tuple[str, ...]
    missing_facts: tuple[str, ...]
    derived_facts: tuple[str, ...]
    rule_trace: tuple[RuleTrace, ...]
    specialties: tuple[SpecialtyAssessment, ...]

    def specialty(self, code: str) -> SpecialtyAssessment:
        """Return the assessment for a specialty code."""
        for result in self.specialties:
            if result.code == code:
                return result
        raise KeyError(f"Unknown specialty code: {code}")


def _compile_rule(rule_id: str, formula: str) -> CompiledRule:
    parts = formula.split("=>")
    if len(parts) != 2:
        raise ValueError(f"{rule_id} must contain exactly one '=>': {formula}")

    premises = tuple(part.strip() for part in parts[0].split("AND"))
    conclusion = parts[1].strip()
    if not conclusion or any(not premise for premise in premises):
        raise ValueError(f"{rule_id} has an empty premise or conclusion: {formula}")

    return CompiledRule(rule_id, premises, conclusion)


def _complementary_atom(atom: str) -> str | None:
    if atom.startswith("Accessible "):
        return "Not accessible " + atom.removeprefix("Accessible ")
    if atom.startswith("Not accessible "):
        return "Accessible " + atom.removeprefix("Not accessible ")
    return None


def _compare(actual: Score, operator: str, required: float) -> bool:
    if operator == ">=":
        return actual >= required
    if operator == "<=":
        return actual <= required
    if operator == ">":
        return actual > required
    if operator == "<":
        return actual < required
    if operator == "==":
        return actual == required
    if operator == "!=":
        return actual != required
    raise ValueError(f"Unsupported comparison operator: {operator}")


def _truth_value(
    premise: str,
    facts: Mapping[str, Score | None],
    derived_facts: set[str],
) -> TruthValue:
    match = _COMPARISON.fullmatch(premise)
    if match:
        criterion, operator, raw_required = match.groups()
        actual = facts.get(criterion)
        if actual is None:
            return "unknown"
        return "true" if _compare(actual, operator, float(raw_required)) else "false"

    if premise in derived_facts:
        return "true"
    complement = _complementary_atom(premise)
    if complement in derived_facts:
        return "false"
    return "unknown"


def _format_score(value: Score) -> str:
    return f"{value:g}"


def _describe_premise(
    premise: str,
    facts: Mapping[str, Score | None],
    derived_facts: set[str],
    trace_by_conclusion: Mapping[str, str],
) -> str:
    match = _COMPARISON.fullmatch(premise)
    if match:
        criterion, operator, raw_required = match.groups()
        required = float(raw_required)
        actual = facts.get(criterion)
        if actual is None:
            return f"{criterion} is unknown (requires {operator} {_format_score(required)})"
        result = "satisfies" if _compare(actual, operator, required) else "fails"
        return f"{criterion} = {_format_score(actual)} {result} {operator} {_format_score(required)}"

    if premise in derived_facts:
        rule_id = trace_by_conclusion.get(premise)
        source = f" (derived by {rule_id})" if rule_id else ""
        return f"{premise}{source}"

    complement = _complementary_atom(premise)
    if complement in derived_facts:
        rule_id = trace_by_conclusion.get(complement)
        source = f" by {rule_id}" if rule_id else ""
        return f"{premise} is false ({complement} was derived{source})"
    return f"{premise} is unknown (no proof derived)"


class ClassicalLogicEngine:
    """Evaluate numeric facts with deterministic, explainable forward chaining.

    Missing profile values stay unknown. A rule fires only when every premise
    is proven true; a known failed prerequisite does not erase unrelated facts.
    """

    def __init__(self, rules: Mapping[str, str] = RULES) -> None:
        self.rules = tuple(_compile_rule(rule_id, formula) for rule_id, formula in rules.items())
        self._validate_rule_catalog()

    def _validate_rule_catalog(self) -> None:
        conclusions = {rule.conclusion for rule in self.rules}
        for code in SPECIALTY_CODES:
            required = {
                f"Accessible {code}",
                f"Not accessible {code}",
                f"Recommended {code}",
            }
            missing = required - conclusions
            if missing:
                raise ValueError(f"Rule catalog is missing conclusions for {code}: {sorted(missing)}")
        for rule in self.rules:
            for premise in rule.premises:
                match = _COMPARISON.fullmatch(premise)
                if match and match.group(1) not in FACT_KEYS:
                    raise ValueError(
                        f"{rule.rule_id} references unknown criterion {match.group(1)}"
                    )
                if not match and premise not in conclusions:
                    raise ValueError(
                        f"{rule.rule_id} references unknown proposition {premise}"
                    )

    @staticmethod
    def _normalize_facts(facts: Mapping[str, Score | None]) -> dict[str, Score | None]:
        unknown_keys = set(facts) - set(FACT_KEYS)
        if unknown_keys:
            raise ValueError(f"Unknown fact keys: {', '.join(sorted(unknown_keys))}")

        normalized: dict[str, Score | None] = {}
        for key in FACT_KEYS:
            value = facts.get(key)
            if value is not None:
                if isinstance(value, bool) or not isinstance(value, (int, float)):
                    raise ValueError(f"{key} must be a number from 0 to 20 or None")
                if not 0 <= value <= 20 or not math.isfinite(value):
                    raise ValueError(f"{key} must be a finite number from 0 to 20 or None")
            normalized[key] = value
        return normalized

    def evaluate(self, facts: Mapping[str, Score | None]) -> ClassicalAssessment:
        """Derive facts and explain specialty access and recommendations."""
        normalized = self._normalize_facts(facts)
        derived_facts: set[str] = set()
        fired_rule_ids: set[str] = set()
        traces: list[RuleTrace] = []

        while True:
            added_fact = False
            for rule in self.rules:
                if rule.rule_id in fired_rule_ids:
                    continue
                if not all(
                    _truth_value(premise, normalized, derived_facts) == "true"
                    for premise in rule.premises
                ):
                    continue

                trace_by_conclusion = {trace.conclusion: trace.rule_id for trace in traces}
                traces.append(
                    RuleTrace(
                        rule_id=rule.rule_id,
                        premises=tuple(
                            _describe_premise(
                                premise,
                                normalized,
                                derived_facts,
                                trace_by_conclusion,
                            )
                            for premise in rule.premises
                        ),
                        conclusion=rule.conclusion,
                    )
                )
                fired_rule_ids.add(rule.rule_id)
                if rule.conclusion not in derived_facts:
                    derived_facts.add(rule.conclusion)
                    added_fact = True
            if not added_fact:
                break

        specialty_results = tuple(
            self._assess_specialty(code, normalized, derived_facts, traces)
            for code in SPECIALTY_CODES
        )
        known_facts = tuple(
            f"{key} = {_format_score(value)}"
            for key, value in normalized.items()
            if value is not None
        )
        missing_facts = tuple(key for key, value in normalized.items() if value is None)

        return ClassicalAssessment(
            known_facts=known_facts,
            missing_facts=missing_facts,
            derived_facts=tuple(
                conclusion
                for conclusion in dict.fromkeys(rule.conclusion for rule in self.rules)
                if conclusion in derived_facts
            ),
            rule_trace=tuple(traces),
            specialties=specialty_results,
        )

    def _assess_specialty(
        self,
        code: str,
        facts: Mapping[str, Score | None],
        derived_facts: set[str],
        traces: list[RuleTrace],
    ) -> SpecialtyAssessment:
        accessible_fact = f"Accessible {code}"
        inaccessible_fact = f"Not accessible {code}"
        recommendation_fact = f"Recommended {code}"

        if accessible_fact in derived_facts and inaccessible_fact in derived_facts:
            raise ValueError(f"Rule catalog derives conflicting access conclusions for {code}")

        access_rule_ids = tuple(
            trace.rule_id
            for trace in traces
            if trace.conclusion in {accessible_fact, inaccessible_fact}
        )
        access_failures = tuple(
            f"{trace.rule_id}: {' AND '.join(trace.premises)}"
            for trace in traces
            if trace.conclusion == inaccessible_fact
        )

        if accessible_fact in derived_facts:
            access_status: AccessStatus = "accessible"
            access_unknowns: tuple[str, ...] = ()
        elif inaccessible_fact in derived_facts:
            access_status = "not_accessible"
            access_unknowns = ()
        else:
            access_status = "unknown"
            access_rule = self._rule_for_conclusion(accessible_fact)
            access_unknowns = tuple(
                _describe_premise(premise, facts, derived_facts, {})
                for premise in access_rule.premises
                if _truth_value(premise, facts, derived_facts) == "unknown"
            )

        recommendation_rule = self._rule_for_conclusion(recommendation_fact)
        if recommendation_fact in derived_facts:
            recommendation_status: RecommendationStatus = "recommended"
            recommendation_failures: tuple[str, ...] = ()
            recommendation_unknowns: tuple[str, ...] = ()
        else:
            failed = tuple(
                _describe_premise(premise, facts, derived_facts, {})
                for premise in recommendation_rule.premises
                if _truth_value(premise, facts, derived_facts) == "false"
            )
            unknown = tuple(
                _describe_premise(premise, facts, derived_facts, {})
                for premise in recommendation_rule.premises
                if _truth_value(premise, facts, derived_facts) == "unknown"
            )
            if not failed and not unknown:
                raise ValueError(
                    f"{recommendation_rule.rule_id} has true premises but did not derive "
                    f"{recommendation_fact}"
                )
            recommendation_status = "unknown" if unknown and not failed else "not_derived"
            recommendation_failures = failed
            recommendation_unknowns = unknown

        return SpecialtyAssessment(
            code=code,
            access_status=access_status,
            recommendation_status=recommendation_status,
            access_rule_ids=access_rule_ids,
            access_failures=access_failures,
            access_unknowns=access_unknowns,
            recommendation_rule_id=recommendation_rule.rule_id,
            recommendation_failures=recommendation_failures,
            recommendation_unknowns=recommendation_unknowns,
        )

    def _rule_for_conclusion(self, conclusion: str) -> CompiledRule:
        for rule in self.rules:
            if rule.conclusion == conclusion:
                return rule
        raise ValueError(f"No rule derives {conclusion}")


def _print_assessment(student_name: str, assessment: ClassicalAssessment) -> None:
    print(f"\nStudent: {student_name}")
    if assessment.missing_facts:
        print(f"  Missing input facts: {', '.join(assessment.missing_facts)}")
    print("  Specialty conclusions:")
    for specialty in assessment.specialties:
        access_label = {
            "accessible": "Accessible",
            "not_accessible": "Not accessible",
            "unknown": "Undetermined",
        }[specialty.access_status]
        recommendation_label = {
            "recommended": "Recommended",
            "not_derived": "No recommendation derived",
            "unknown": "Recommendation undetermined",
        }[specialty.recommendation_status]
        print(f"    {specialty.code}: {access_label}; {recommendation_label}")
        for evidence in specialty.access_failures:
            print(f"      Access proof: {evidence}")
        for evidence in specialty.access_unknowns:
            print(f"      Missing access evidence: {evidence}")
        if specialty.recommendation_status == "recommended":
            print(f"      Recommendation proof: {specialty.recommendation_rule_id}")
        for evidence in specialty.recommendation_failures:
            print(f"      Recommendation condition not met: {evidence}")
        for evidence in specialty.recommendation_unknowns:
            print(f"      Missing recommendation evidence: {evidence}")

    print("  Forward-chaining proof trace:")
    if not assessment.rule_trace:
        print("    No rules fired.")
    for trace in assessment.rule_trace:
        print(
            f"    {trace.rule_id}: {' AND '.join(trace.premises)}"
            f" => {trace.conclusion}"
        )


def main() -> None:
    parser = argparse.ArgumentParser(description="Run classical orientation reasoning.")
    parser.add_argument(
        "--student",
        help="Evaluate one student by exact name; by default, evaluate every profile.",
    )
    args = parser.parse_args()

    from main import build_facts, load_json

    students = load_json("profiles.json")
    student_facts = build_facts(students)
    if args.student is not None and args.student not in student_facts:
        parser.error(f"unknown student {args.student!r}; choose from: {', '.join(student_facts)}")

    selected_names = [args.student] if args.student is not None else list(student_facts)
    engine = ClassicalLogicEngine()
    print("CLASSICAL LOGIC ORIENTATION")
    print("===========================")
    for name in selected_names:
        _print_assessment(name, engine.evaluate(student_facts[name]))


if __name__ == "__main__":
    main()
