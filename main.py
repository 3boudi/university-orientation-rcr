import json
from pathlib import Path

from rules import RULES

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


# ---------- 3. Moteur d'inférence (chaînage avant monotone) ----------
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


# ---------- 4. Justification ----------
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


# ---------- 5. Résultat & Tests ----------
def specialty_status(code: str, derived: set[str]) -> tuple[str, str]:
    if f"Recommended {code}" in derived:
        return "Recommandée", "R"
    if f"Accessible {code}" in derived:
        return "Accessible", "A"
    if f"Not accessible {code}" in derived:
        return "Non accessible", "N"
    return "Inconnu", "?"


def main() -> None:
    profiles = load_profiles()
    summary = []
    complete_combinations = set()
    incomplete_count = 0

    for name, profile in profiles.items():
        facts = build_facts(profile)
        derived, fired = forward_chaining(facts)

        print(f"\n==================== {name} ====================")
        print("Chaînage avant :")
        if not fired:
            print("  Aucune règle déclenchée.")
        for rule in fired:
            conds = " ET ".join(explain(c, facts, derived) for c in rule["if"])
            print(f"  {rule['id']} : {conds}  =>  {rule['then']}")

        print("Résultat :")
        letters = []
        for code in SPECIALTIES:
            label, letter = specialty_status(code, derived)
            letters.append(letter)
            print(f"  {code} : {label}")

        combo = "".join(letters)
        if "?" in combo:
            incomplete_count += 1
        else:
            complete_combinations.add(combo)
        summary.append((name, letters[0], letters[1], letters[2]))

        print("Justification (spécialités non recommandées) :")
        any_missing = False
        for code in SPECIALTIES:
            if f"Recommended {code}" in derived:
                continue
            any_missing = True
            if f"Accessible {code}" in derived:
                rule = RECOMMEND_RULES[code]
                failed = [explain(c, facts, derived) for c in rule["if"] if not is_true(c, facts, derived)]
                print(f"  {code} ({rule['id']}) -> {' ; '.join(failed)}")
            else:
                rule = ACCESS_RULES[code]
                failed = [explain(c, facts, derived) for c in rule["if"] if not is_true(c, facts, derived)]
                print(f"  {code} ({rule['id']}) -> {' ; '.join(failed)}")
        if not any_missing:
            print("  Toutes les spécialités sont recommandées.")

    print("\n==================== TESTS ====================")
    print(f"{'Nom':<12} | AI | SE | CS")
    print("-" * 28)
    for name, ai, se, cs in summary:
        print(f"{name:<12} |  {ai} |  {se} |  {cs}")
    print(f"\nTotal étudiants : {len(summary)} (dont {incomplete_count} avec accès inconnu '?')")
    print(f"Combinaisons complètes couvertes : {len(complete_combinations)} / 17")


if __name__ == "__main__":
    main()
