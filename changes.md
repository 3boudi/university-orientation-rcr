# Proposed Project Changes

This document describes the requested profile and rule updates. The project files themselves have not been changed; apply the steps below when implementing the update.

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

The current repository is a knowledge-modeling foundation; the classical, default, and fuzzy reasoning engines described in the README are separate planned work. These profile and rule changes prepare the shared data/UI for those engines but do not implement their reasoning behavior.
