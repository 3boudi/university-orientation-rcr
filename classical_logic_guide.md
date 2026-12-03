# Classical Logic Engine: Detailed Guide

This guide explains how [`classical_engine.py`](./classical_engine.py) and
[`tests/test_classical.py`](./tests/test_classical.py) represent facts, apply
rules, report conclusions, and verify the behavior. The implementation is a
small, deterministic forward-chaining reasoner for the university-orientation
profiles in `data/profiles.json`.

## 1. What the engine does

For each student, the engine:

1. Receives named numeric facts for grades, skills, and specialty interests.
2. Evaluates the conditions in `rules.py`.
3. Adds conclusions when every premise of a rule is proven true.
4. Repeats rule application until no new conclusions can be added.
5. Reports access and recommendation outcomes with a rule-by-rule proof trace.

The program is intentionally rule-based and explainable. It does not use a
machine-learning model, assign probabilities, or infer a missing score.

## 2. How student data becomes facts

The JSON profile format uses three ordered arrays:

| Array | Position | Named fact |
| --- | ---: | --- |
| `grades` | 0 | `Algorithms` |
| `grades` | 1 | `Programming` |
| `grades` | 2 | `Mathematics` |
| `skills` | 0 | `AlgorithmicSkill` |
| `skills` | 1 | `ProgrammingSkill` |
| `skills` | 2 | `NetworkSkill` |
| `skills` | 3 | `AnalyticalSkill` |
| `interests` | 0 | `InterestAI` |
| `interests` | 1 | `InterestSE` |
| `interests` | 2 | `InterestCS` |

These positions match `data/criteria.json`. Each observed value is a number on
the `/20` scale. JSON `null` becomes Python `None` and means **unknown**.
`main.build_facts()` performs the array-to-name conversion used by the engine.

For example, the beginning of a profile is translated conceptually as:

```python
# Ahmed's observed scores become named input facts.
{
    "Algorithms": 17,
    "Programming": 16,
    "Mathematics": 18,
    "AlgorithmicSkill": 18,
    # ...
}
```

An unknown entry is kept unknown:

```python
# A missing NetworkSkill does not become zero.
{
    "Algorithms": 14,
    "NetworkSkill": None,
}
```

`ClassicalLogicEngine._normalize_facts()` fills omitted fact names with
`None`, rejects names that are not in `FACT_KEYS`, rejects booleans and
non-numeric values, and checks that observed scores are finite and between 0
and 20.

## 3. Facts and rule notation

The human-readable rules live in `rules.py`. A rule has the form:

```text
R1: Algorithms >= 10 AND Mathematics >= 10 => Accessible AI
```

The left side contains premises. `AND` means **every** premise must be true.
The right side is the conclusion that will be added to the derived fact base.
For example, the rule can be written in predicate-style notation for a student
`s` as:

```text
Algorithms(s) >= 10 ∧ Mathematics(s) >= 10 → AccessibleAI(s)
```

The engine uses readable strings such as `Accessible AI` for derived
propositions, while numeric comparisons read values from the student's named
facts.

### Rule groups

| Rules | Purpose | Example conclusion |
| --- | --- | --- |
| `R1`–`R3` | Derive access when all required thresholds are met | `Accessible AI` |
| `R4`–`R6` | Derive a formal recommendation for an accessible specialty | `Recommended SE` |
| `R7`–`R9` | Derive additional specialty-fit observations | `Strong cybersecurity fit CS` |
| `R10`–`R15` | Derive ineligibility from a known failed prerequisite | `Not accessible AI` |

`R7`–`R9` are supplemental fit conclusions; they are not substitutes for the
formal `Recommended AI`, `Recommended SE`, and `Recommended CS` conclusions
from `R4`–`R6`.

The frontend catalog mirrors the same formulas so the knowledge-base view can
display them. The Python engine loads `RULES` directly from `rules.py`.

## 4. How rule formulas are compiled

`_compile_rule()` turns each formula string into a `CompiledRule` containing:

- `rule_id`: its stable identifier, such as `R4`;
- `premises`: a tuple of individual conditions;
- `conclusion`: the proposition to derive.

For example:

```python
# "AND" is split into separate premises, and whitespace is trimmed.
premises = (
    "Accessible AI",
    "Mathematics >= 14",
    "AlgorithmicSkill >= 14",
    "InterestAI >= 14",
)
conclusion = "Recommended AI"
```

The current rule syntax supports conjunctions, numeric comparisons, and
propositional premises produced by other rules. It does not parse `OR`,
parentheses, or arbitrary predicate-language expressions.

When the engine starts, `_validate_rule_catalog()` checks that each specialty
has rules capable of deriving `Accessible`, `Not accessible`, and
`Recommended` conclusions. It also checks that numeric conditions refer to
known fact names and propositional premises refer to conclusions in the rule
catalog. Invalid rules produce an explicit `ValueError`.

## 5. Three-valued premise evaluation

`_truth_value()` returns one of three values:

| Result | Meaning | Example |
| --- | --- | --- |
| `true` | The observed value satisfies the condition, or a prior rule derived the proposition. | `Algorithms = 17` satisfies `Algorithms >= 10`. |
| `false` | The observed value fails the condition, or the complementary access proposition was derived. | `Mathematics = 8` fails `Mathematics >= 10`. |
| `unknown` | The required input is missing, or no rule has proved the proposition. | `Mathematics = None` for `Mathematics >= 10`. |

The comparison regular expression separates the fact name, operator, and
threshold. `_compare()` applies one of `>=`, `<=`, `>`, `<`, `==`, or `!=`.

An absent score is **not** interpreted as zero. Likewise, not proving
`Accessible AI` is not automatically proof of `Not accessible AI`. The
explicit rules `R10`–`R15` derive ineligibility only when a known score is
below a required threshold.

This distinction is important for incomplete profiles:

```text
# No known failure and one missing access requirement:
AI access = unknown

# A known failure exists, even if another requirement is missing:
AI access = not_accessible (supported by the known-failure rule)
```

## 6. Forward-chaining deduction

`ClassicalLogicEngine.evaluate()` is the main inference operation. In
simplified, annotated form, its loop works like this:

```python
# Start with no derived propositions; input scores remain separate facts.
derived_facts = set()
fired_rule_ids = set()
traces = []

while True:
    added_fact = False

    # Visit rules in the stable order supplied by rules.py.
    for rule in rules:
        if rule.rule_id in fired_rule_ids:
            continue

        # A rule fires only when every premise is proven true.
        if all(premise_is_true(p, facts, derived_facts) for p in rule.premises):
            # Record the actual matching evidence before adding the result.
            traces.append(make_proof_trace(rule, facts, derived_facts))
            fired_rule_ids.add(rule.rule_id)

            # Newly derived propositions can enable later rules.
            if rule.conclusion not in derived_facts:
                derived_facts.add(rule.conclusion)
                added_fact = True

    # Stop once a complete pass adds nothing new.
    if not added_fact:
        break
```

The implementation uses helper functions rather than the pseudocode above:

- `_truth_value()` decides whether each premise is true, false, or unknown.
- `_describe_premise()` creates readable proof evidence.
- `RuleTrace` stores the rule ID, matched premises, and conclusion.

The repeated passes allow conclusions to depend on earlier conclusions. For
example, `R1` can derive `Accessible AI`; then `R4` can use that proposition
along with the student's math, algorithmic-skill, and AI-interest scores.
The algorithm terminates because it fires each rule at most once and only
adds conclusions from the finite rule catalog.

## 7. Results and explanations

The engine returns immutable dataclasses:

### `RuleTrace`

Each trace records:

- the fired rule ID;
- a readable description of each premise at the time it matched;
- the conclusion added by the rule.

Example:

```text
R4:
  Accessible AI (derived by R1)
  AND Mathematics = 16 satisfies >= 14
  AND AlgorithmicSkill = 16 satisfies >= 14
  AND InterestAI = 17 satisfies >= 14
  => Recommended AI
```

### `SpecialtyAssessment`

For each of `AI`, `SE`, and `CS`, the result contains:

- `access_status`: `accessible`, `not_accessible`, or `unknown`;
- `recommendation_status`: `recommended`, `not_derived`, or `unknown`;
- IDs of rules that proved access or ineligibility;
- known failed access requirements;
- unknown access requirements;
- the formal recommendation rule ID and any failed or unknown premises.

`not_derived` means the recommendation rule did not fire; it is deliberately
not named `not_recommended`, because classical logic does not infer a
proposition's negation merely from a lack of proof.

If both `Accessible <code>` and `Not accessible <code>` are derived, the
engine raises `ValueError` rather than hiding a contradiction.

### `ClassicalAssessment`

The whole-student result contains:

- `known_facts`: readable values that were present;
- `missing_facts`: fact names whose values were unknown or omitted;
- `derived_facts`: conclusions in rule-catalog order;
- `rule_trace`: all fired rules in execution order;
- `specialties`: the three specialty assessments.

The helper `assessment.specialty("AI")` retrieves a single specialty result.
It raises `KeyError` for a code that was not evaluated.

## 8. Running the engine

From the repository root:

```powershell
# Evaluate all profiles and print their outcomes and proof traces.
python classical_engine.py

# Print only one student's outcome and proof trace.
python classical_engine.py --student Yasmine
```

The CLI loads `data/profiles.json`, calls `main.build_facts()`, and evaluates
each student with one `ClassicalLogicEngine`. `--student` uses an exact,
case-sensitive name. An unknown name is reported as a command-line error with
the list of available names.

For every student, the CLI prints:

1. Any missing input fact names.
2. Access and recommendation status for each specialty.
3. Known failed conditions or missing evidence for unresolved results.
4. The complete forward-chaining trace with rule IDs and matched values.

## 9. How the tests work

The test module uses Python's built-in `unittest` framework, so no additional
test dependency is needed. Its `setUpClass()` loads the profile JSON once,
converts every profile through `build_facts()`, and creates a shared engine.
The helper `evaluate(name)` keeps individual cases concise.

Run the suite with:

```powershell
python -m unittest discover -s tests -v
```

The tests cover:

1. **Every profile and determinism** — all 28 profiles produce three
   specialty results, every trace rule ID exists in `rules.py`, and repeated
   evaluations return equal results.
2. **Specialty-focused students and an all-rounder** — `Meriem` is an AI
   match, `Farid` an SE match, and `Imane` a CS match; `Yasmine` is accessible
   and recommended for all three.
3. **Threshold boundaries** — `Walid` meets the access minimums exactly, while
   `Nadia`'s `Algorithms = 9.9` triggers the explicit access-failure rules.
4. **Missing access facts** — `Dounia` has unknown AI access but proven SE and
   CS access; `Amal` has unknown access for all specialties; `Tarek` has known
   failures for AI and SE but unknown CS access.
5. **Missing recommendation evidence** — `Rania` is accessible to AI, but the
   missing AI-interest value leaves its recommendation status unknown.
6. **Proof provenance** — `Yasmine`'s `R4` trace cites `Accessible AI`
   derived earlier by `R1`.
7. **Invalid input and rules** — out-of-range values, unknown fact names, and
   rules that refer to an unknown criterion raise `ValueError`.
8. **No supplied facts** — an empty fact mapping leaves all access statuses
   unknown and fires no rules.

The tests verify not only final labels but also the distinctions that matter
for classical reasoning: proven conclusions, proven failures, and propositions
that remain undetermined because the evidence is missing.

## 10. Scope and future integration

The Python engine and CLI implement the reasoning core and its proof output.
The repository does not yet expose a FastAPI endpoint or a dedicated React
classical-logic view. Those can later consume the returned dataclasses (or a
serialized equivalent) to display the same specialty statuses and proof
trace.
