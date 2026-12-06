import json
from pathlib import Path

from rules import DEFAULT_RULES, RULES

DATA_DIR = Path(__file__).parent / "data"
SPECIALTIES = ["AI", "SE", "CS"]
RECOMMEND_RULES = {r["then"].removeprefix("Recommended "): r for r in RULES if r["then"].startswith("Recommended ")}
ACCESS_RULES = {r["then"].removeprefix("Accessible "): r for r in RULES if r["then"].startswith("Accessible ")}


# ---------- 1. Profils des étudiants ----------
def load_profiles() -> dict:
    with open(DATA_DIR / "profiles.json", "r", encoding="utf-8") as file:
        return json.load(file)


# ---------- 2. Faits ----------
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


# ---------- 5. Justification ----------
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


# ---------- 6. Résultat & Comparaison ----------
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

        summary.append((name, c_combo, d_combo, ", ".join(revisions) or "-"))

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
    print(f"{'Nom':<12} | Classique | Défaut  | Révisions")
    print("-" * 52)
    for name, c_combo, d_combo, revs in summary:
        mark = " *" if c_combo != d_combo else ""
        print(f"{name:<12} |   {c_combo}   |  {d_combo}  | {revs}{mark}")
    print(f"\nTotal étudiants : {len(summary)} (dont {incomplete_count} avec accès inconnu '?' en classique)")
    print(f"Combinaisons complètes classiques : {len(complete_combinations)} / 17")
    print(f"Profils avec révision (défaut)    : {revised_profiles}")
    print(f"Profils différents (* C vs D)     : {diff_profiles}")


if __name__ == "__main__":
    main()
