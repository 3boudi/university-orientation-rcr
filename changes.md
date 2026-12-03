# Original Change Proposal (Superseded)

# Proposed Project Changes

This document records the original profile and rule update plan; the implementation status is summarized below.

## 1. `data/profiles.json`

- Make student profiles more distinct, including clear AI-focused, software-focused, cybersecurity-focused, balanced, and borderline examples.
- Add additional profiles if useful to demonstrate these different strengths.
- Mark selected unknown grades, skills, or interests as JSON `null`. Choose examples that affect different specialties, so it is possible to see how a reasoning approach handles incomplete evidence.
- Keep each profile consistent with the existing `grades`, `skills`, and `interests` array layout and criterion ordering in `data/criteria.json`.
- Treat `null` as unknown, never as a score of zero.

## 2. `rules.py`

- Expand `RULES` beyond its current six entries. Add clear, non-duplicate rules for each specialty that use existing criteria and produce explainable conclusions.
- Give each rule a unique sequential ID and keep its formula in the same readable `condition AND condition => conclusion` format.
- Ensure rules involving missing facts do not implicitly treat those facts as false or zero.

## 3. `frontend/src/data/knowledgeBase.ts`

- Keep `BASE_RULES` synchronized with `rules.py`, including each new ID, formula, category, and specialty.
- Update access-condition evaluation to distinguish a known failing threshold (`false`) from a threshold whose value is unknown (`null`).
- Treat a specialty as inaccessible when any known threshold fails, accessible when all thresholds pass, and unknown when no threshold fails but at least one is missing.
- Make academic-average calculation unavailable when one or more required grades are unknown.

## 4. `frontend/src/types/orientation.ts`

- Allow `null` in raw profile arrays and in each `StudentFacts` value.
- Allow access checks to carry an unknown actual value and a three-valued result (`true`, `false`, or `null`).
- Allow the overall specialty-access result to be unknown as well.

## 5. `frontend/src/components/StudentDetail.tsx`

- Show missing criteria as “Unknown” and let the user fill them in or clear a value to mark it missing again.
- Show specialty access as Accessible, Not met, or Unknown according to the three-valued evaluation.
- Avoid showing a numeric academic average if any required grade is missing.
- Do not draw the full profile chart when it would disguise missing values as zeros; explain why the chart is unavailable.

## 6. `frontend/src/components/StudentList.tsx`

- Show incomplete access results separately from confirmed access or confirmed lack of access.
- Use a non-numeric placeholder for the academic average when it cannot be calculated.
- Keep specialty filtering limited to confirmed accessible results.

## 7. `frontend/src/components/KnowledgeBaseView.tsx`

- Replace the fixed “All (6)” label with a count derived from `BASE_RULES`, so it stays correct as rules are added.
- Continue displaying every rule from the shared frontend catalog.

## 8. `frontend/src/styles/look-rcr.css`

- Add restrained styles for unknown values and unavailable charts, using existing project color and typography variables.
- Keep unknown values visually distinct without styling them as either passing or failing.

## 9. `main.py`

- Preserve unknown values while converting the profile arrays into named facts; do not substitute a default score.
- Keep the printed student facts and rule list compatible with the expanded profile and rule data.

## 10. `README.md`

- Document that `null` profile values mean unknown, not zero.
- Update any description of the current rule/profile counts if one is added, so it does not become stale.

## Verification after implementation

- Validate the JSON profile file and run `python main.py` to check profile fact construction and rule output.
- Run `npm run build` in `frontend` to type-check nullable facts and build the interface.
- Manually verify at least one complete profile and each profile with missing data: known failing thresholds should remain Not met, incomplete-but-not-failing thresholds should display Unknown, and clearing a value in the editor should restore the unknown state.

At the time this proposal was written, the classical, default, and fuzzy reasoning engines were separate planned work. The profile and rule updates were later applied, and the classical Python engine is now implemented; see the implementation summary below.

# Implemented Project Changes

The profile, rule, missing-value, and documentation updates below have been applied.

## 1. `data/profiles.json`

- Expanded the benchmark to 28 profiles with specialty-focused, balanced, exact-threshold, near-threshold, mismatched-interest, low-score, and incomplete-data cases.
- Added missing values across grades, skills, and interests, including unknowns alongside known threshold failures.
- Preserved the fixed `grades` (3), `skills` (4), and `interests` (3) array lengths and their ordering from `data/criteria.json`; `null` means unknown, not zero.
- Documented representative scenarios and shared missing-value rules for classical, default, and fuzzy engines in `README.md`.

## 2. `rules.py`

- Defined 15 explainable rules: positive access/recommendation rules, additional fit rules, and explicit rules for known prerequisite failures.
- Kept each rule's unique sequential ID and readable `condition AND condition => conclusion` formula mirrored in the frontend catalog.
- Missing facts do not satisfy a premise or act as numeric zero.

## 3. `frontend/src/data/knowledgeBase.ts`

- Keep `BASE_RULES` synchronized with `rules.py`, including each new ID, formula, category, and specialty.
- Update access-condition evaluation to distinguish a known failing threshold (`false`) from a threshold whose value is unknown (`null`).
- Treat a specialty as inaccessible when any known threshold fails, accessible when all thresholds pass, and unknown when no threshold fails but at least one is missing.
- Make academic-average calculation unavailable when one or more required grades are unknown.

## 4. `frontend/src/types/orientation.ts`

- Allow `null` in raw profile arrays and in each `StudentFacts` value.
- Allow access checks to carry an unknown actual value and a three-valued result (`true`, `false`, or `null`).
- Allow the overall specialty-access result to be unknown as well.

## 5. `frontend/src/components/StudentDetail.tsx`

- Show missing criteria as “Unknown” and let the user fill them in or clear a value to mark it missing again.
- Show specialty access as Accessible, Not met, or Unknown according to the three-valued evaluation.
- Avoid showing a numeric academic average if any required grade is missing.
- Do not draw the full profile chart when it would disguise missing values as zeros; explain why the chart is unavailable.

## 6. `frontend/src/components/StudentList.tsx`

- Show incomplete access results separately from confirmed access or confirmed lack of access.
- Use a non-numeric placeholder for the academic average when it cannot be calculated.
- Keep specialty filtering limited to confirmed accessible results.

## 7. `frontend/src/components/KnowledgeBaseView.tsx`

- Replace the fixed “All (6)” label with a count derived from `BASE_RULES`, so it stays correct as rules are added.
- Continue displaying every rule from the shared frontend catalog.

## 8. `frontend/src/styles/look-rcr.css`

- Add restrained styles for unknown values and unavailable charts, using existing project color and typography variables.
- Keep unknown values visually distinct without styling them as either passing or failing.

## 9. `main.py`

- Preserve unknown values while converting the profile arrays into named facts; do not substitute a default score.
- Display unknown facts as “Unknown” and keep the printed rule list compatible with the expanded rule data.

## 10. `frontend/src/App.tsx`

- Allow the student editor to pass `null` values through to the profile state so clearing an input restores the unknown state.

## 11. `classical_engine.py`

- Add a deterministic forward-chaining engine for numeric conditions and derived propositions.
- Return known/missing inputs, derived conclusions, specialty access/recommendation statuses, and a premise-by-premise proof trace.
- Expose a CLI for all profiles or one selected student, including rule IDs and matched input values.

## 12. `tests/test_classical.py`

- Test every profile, specialty-focused cases, threshold boundaries, missing facts, known failures with unknown values, recommendation uncertainty, trace content, determinism, and invalid input.

## 13. `README.md`

- Document that `null` profile values mean unknown, not zero.
- Update any description of the current rule/profile counts if one is added, so it does not become stale.

## Verification

- The profile JSON parsed successfully and `python main.py` printed all profiles, displayed missing facts as “Unknown”, and listed all 15 rules.
- The expanded data contains 28 profiles, including 10 profiles with at least one missing attribute.
- Profile structure/value checks and `git diff --check` passed.
- `npm.cmd --prefix frontend run build` passed TypeScript checking and produced a production build.
- Runtime checks confirmed specialty-focused profiles, exact-threshold passes, missing-only uncertainty, known failures alongside unknowns, and incomplete averages.
- Access is accessible when all thresholds pass, inaccessible when any known threshold fails, and unknown when no threshold fails but one or more values are missing. Specialty filters include confirmed-access matches only.
- `python -m unittest discover -s tests -v` passed the classical engine test suite, including all 28 profiles.

The classical Python reasoning core is implemented. Its FastAPI endpoint and frontend view, along with the default and fuzzy engines, remain planned work.
