import json
from pathlib import Path

from rules import DEFAULT_RULES, FUZZY_INPUTS, FUZZY_INPUT_SETS, FUZZY_OUTPUT_SETS, FUZZY_RULES, RULES

DATA_DIR = Path(__file__).parent / "data"
SPECIALTIES = ["AI", "SE", "CS"]
RECOMMEND_RULES = {r["then"].removeprefix("Recommended "): r for r in RULES if r["then"].startswith("Recommended ")}
ACCESS_RULES = {r["then"].removeprefix("Accessible "): r for r in RULES if r["then"].startswith("Accessible ")}


# ---------- 1. Profils des étudiants ----------
def load_profiles() -> dict:
    with open(DATA_DIR / "profiles.json", "r", encoding="utf-8") as file:
        return json.load(file)


#
#  ---------- 2. Faits ----------
def build_facts(profile: dict) -> dict:
    grades, skills, interests = profile["grades"], profile["skills"], profile["interests"]
    return {
        "Algorithms": grades[0],
        "Programming": grades[1],
        "Mathematics": grades[2],
        "AlgorithmicSkill": skills[0],
        "ProgrammingSkill": skills[1],
        "NetworkSkill": skills[2],
        "AnalyticalSkill": skills[3],
        "InterestAI": interests[0],
        "InterestSE": interests[1],
        "InterestCS": interests[2],
    }


# ---------- 3. Moteur d'inférence classique (chaînage avant monotone) ----------
def is_true(condition, facts: dict, derived: set[str]) -> bool:
    if isinstance(condition, str):
        return condition in derived

    left, op, right = condition
    a = facts[left]
    b = facts[right] if isinstance(right, str) else right
    if a is None or b is None:
        return False

    if op == ">=":
        return a >= b
    if op == "<":
        return a < b
    if op == ">":
        return a > b
    if op == "==":
        return a == b
    raise ValueError(f"Opérateur non supporté : {op}")


def forward_chaining(facts: dict) -> tuple[set[str], list[dict]]:
    derived: set[str] = set()
    fired: list[dict] = []
    new_fact = True

    while new_fact:
        new_fact = False
        for rule in RULES:
            if rule["then"] in derived:
                continue
            if all(is_true(c, facts, derived) for c in rule["if"]):
                derived.add(rule["then"])
                fired.append(rule)
                new_fact = True

    return derived, fired


# ---------- 4. Moteur par défaut pur (Logique de Reiter : W + D) ----------
def default_reasoning(facts: dict) -> tuple[set[str], list[tuple[dict, list]]]:
    # W : faits connus + exceptions dures (échecs d'accès)
    derived: set[str] = set()
    if is_true(("Algorithms", ">=", 10), facts, derived):
        derived.add("PassAlgorithms")
    for code, conds in [
        ("AI", [("Algorithms", "<", 10), ("Mathematics", "<", 10)]),
        ("SE", [("Algorithms", "<", 10), ("Programming", "<", 10)]),
        ("CS", [("Algorithms", "<", 10), ("NetworkSkill", "<", 8)]),
    ]:
        if any(is_true(c, facts, derived) for c in conds):
            derived.add(f"Not accessible {code}")

    # D : règles par défaut α : M(β) / γ (révision si une exception ¬β ∈ W)
    trace: list[tuple[dict, list]] = []
    for rule in DEFAULT_RULES:
        if rule["then"] in derived or not all(is_true(c, facts, derived) for c in rule["if"]):
            continue
        contrary = [c for c in rule["unless"] if is_true(c, facts, derived)]
        if not contrary:
            derived.add(rule["then"])
        trace.append((rule, contrary))

    return derived, trace


# ---------- 5. Moteur flou (Mamdani : Fuzzification -> MIN/MAX -> Centroid) ----------
def membership(x: float, spec: tuple) -> float:
    kind = spec[0]
    if kind == "trap_low":
        _, a, b = spec
        return 1.0 if x <= a else (0.0 if x >= b else (b - x) / (b - a))
    if kind == "trap_high":
        _, a, b = spec
        return 0.0 if x <= a else (1.0 if x >= b else (x - a) / (b - a))
    if kind == "tri":
        _, a, b, c = spec
        if x <= a or x >= c:
            return 0.0
        if x == b:
            return 1.0
        return (x - a) / (b - a) if x < b else (c - x) / (c - b)
    raise ValueError(f"Type de fonction inconnu : {kind}")


def avg_known(values: list) -> float | None:
    known = [v for v in values if v is not None]
    return sum(known) / len(known) if known else None


def fuzzy_reasoning(facts: dict) -> dict[str, dict]:
    results: dict[str, dict] = {}
    for code in SPECIALTIES:
        acad_keys, skill_keys, int_key = FUZZY_INPUTS[code]
        acad = avg_known([facts[k] for k in acad_keys])
        skills = avg_known([facts[k] for k in skill_keys])
        interest = facts[int_key]

        if acad is None or skills is None or interest is None:
            results[code] = {"score": None, "inputs": {"Academic": acad, "Skills": skills, "Interest": interest}, "mu": {}, "fired": []}
            continue

        mu = {
            var: {term: membership(val, spec) for term, spec in FUZZY_INPUT_SETS.items()}
            for var, val in (("Academic", acad), ("Skills", skills), ("Interest", interest))
        }

        agg = {"Faible": 0.0, "Moyen": 0.0, "Élevé": 0.0}
        fired = []
        for rule in FUZZY_RULES:
            alpha = min(mu[var][term] for var, term in rule["if"])
            if alpha > 0:
                fired.append((rule["id"], alpha, rule["then"]))
                agg[rule["then"]] = max(agg[rule["then"]], alpha)

        num = den = 0.0
        for z in range(0, 101):
            m = max(min(agg[t], membership(z, spec)) for t, spec in FUZZY_OUTPUT_SETS.items())
            num += z * m
            den += m
        score = round(num / den, 1) if den > 0 else None

        results[code] = {
            "score": score,
            "inputs": {"Academic": round(acad, 2), "Skills": round(skills, 2), "Interest": round(interest, 2)},
            "mu": mu,
            "fired": fired,
        }
    return results


def fuzzy_best_label(f_results: dict[str, dict]) -> str:
    scored = [(code, r["score"]) for code, r in f_results.items() if r["score"] is not None]
    if not scored:
        return "N/A"
    max_score = max(s for _, s in scored)
    leaders = [code for code, s in scored if s == max_score]
    if len(leaders) > 1:
        return f"Tie {max_score:.1f}%"
    return f"{leaders[0]} {max_score:.1f}%"


# ---------- 6. Justification ----------
def fmt_val(value) -> str:
    return "?" if value is None else f"{value:g}"


def explain(condition, facts: dict, derived: set[str]) -> str:
    if isinstance(condition, str):
        if condition in derived:
            return f"{condition} [OK]"
        return f"{condition} (non déduit) [X]"

    left, op, right = condition
    a = facts[left]
    b = facts[right] if isinstance(right, str) else right
    right_str = f"{right}({fmt_val(b)})" if isinstance(right, str) else fmt_val(b)
    ok = is_true(condition, facts, derived)
    tag = "[OK]" if ok else ("[X manquant]" if a is None or b is None else "[X]")
    return f"{left}({fmt_val(a)}) {op} {right_str} {tag}"


# ---------- 7. Résultat & Comparaison ----------
def specialty_status(code: str, derived: set[str]) -> tuple[str, str]:
    if f"Recommended {code}" in derived:
        return "Recommandée", "R"
    if f"Accessible {code}" in derived:
        return "Accessible", "A"
    if f"Not accessible {code}" in derived:
        return "Non accessible", "N"
    return "Inconnu", "?"


def format_combo(derived: set[str]) -> str:
    return " ".join(specialty_status(code, derived)[1] for code in SPECIALTIES)


def main() -> None:
    profiles = load_profiles()
    summary = []
    complete_combinations = set()
    incomplete_count = 0
    revised_profiles = 0
    diff_profiles = 0

    for name, profile in profiles.items():
        facts = build_facts(profile)
        c_derived, c_fired = forward_chaining(facts)
        d_derived, d_trace = default_reasoning(facts)
        f_results = fuzzy_reasoning(facts)

        print(f"\n==================== {name} ====================")
        print("Logique classique (chaînage avant) :")
        if not c_fired:
            print("  Aucune règle déclenchée.")
        for rule in c_fired:
            conds = " ET ".join(explain(c, facts, c_derived) for c in rule["if"])
            print(f"  {rule['id']} : {conds}  =>  {rule['then']}")

        print("Logique par défaut (Reiter) :")
        if not d_trace:
            print("  Aucune règle par défaut applicable.")
        for rule, contrary in d_trace:
            conds = " ET ".join(explain(c, facts, d_derived) for c in rule["if"])
            if contrary:
                exc = " ; ".join(explain(c, facts, d_derived) for c in contrary)
                print(f"  {rule['id']} : {conds}  =>  {rule['then']} (provisoire)  -> RÉVISÉE : {exc}")
            else:
                print(f"  {rule['id']} : {conds}  =>  {rule['then']} (provisoire)  -> maintenue")

        c_combo = format_combo(c_derived)
        d_combo = format_combo(d_derived)
        revisions = [rule["id"] for rule, contrary in d_trace if contrary]

        print(f"Résultat Classique : AI {c_combo[0]} | SE {c_combo[2]} | CS {c_combo[4]}")
        print(f"Résultat Défaut    : AI {d_combo[0]} | SE {d_combo[2]} | CS {d_combo[4]}")

        if "?" in c_combo:
            incomplete_count += 1
        else:
            complete_combinations.add(c_combo.replace(" ", ""))
        if revisions:
            revised_profiles += 1
        if c_combo != d_combo:
            diff_profiles += 1

        diff_label = "OUI" if c_combo != d_combo else "NON"
        fuzzy_top = fuzzy_best_label(f_results)
        summary.append((name, c_combo, d_combo, diff_label, fuzzy_top))

        print("Logique floue (Mamdani — Suitability /100, séparée de l'accès officiel) :")
        ranked = sorted(f_results.items(), key=lambda kv: (-1 if kv[1]["score"] is None else kv[1]["score"]), reverse=True)
        for rank, (code, res) in enumerate(ranked, 1):
            if res["score"] is None:
                print(f"  {rank}. {code} : N/A (donnée manquante)")
            else:
                top_rules = ", ".join(f"{rid}({a:.2f}->{out})" for rid, a, out in res["fired"])
                print(f"  {rank}. {code} : {res['score']:.1f}%  [{top_rules}]")

        print("Justification classique (spécialités non recommandées) :")
        any_missing = False
        for code in SPECIALTIES:
            if f"Recommended {code}" in c_derived:
                continue
            any_missing = True
            rule = RECOMMEND_RULES[code] if f"Accessible {code}" in c_derived else ACCESS_RULES[code]
            failed = [explain(c, facts, c_derived) for c in rule["if"] if not is_true(c, facts, c_derived)]
            print(f"  {code} ({rule['id']}) -> {' ; '.join(failed)}")
        if not any_missing:
            print("  Toutes les spécialités sont recommandées.")

    print("\n==================== TESTS & COMPARAISON ====================")
    print(f"{'Nom':<12} | Classique | Défaut  | Différence | Fuzzy Top")
    print("-" * 64)
    for name, c_combo, d_combo, diff_label, fuzzy_top in summary:
        print(f"{name:<12} |   {c_combo}   |  {d_combo}  | {diff_label:<10} | {fuzzy_top}")
    print(f"\nTotal étudiants : {len(summary)} (dont {incomplete_count} avec accès inconnu '?' en classique)")
    print(f"Combinaisons complètes classiques : {len(complete_combinations)} / 17")
    print(f"Profils avec révision (défaut)    : {revised_profiles}")
    print(f"Profils différents (C vs D)       : {diff_profiles}")


if __name__ == "__main__":
    main()
