import json
from pathlib import Path

from rules import RULES

DATA_DIR = Path(__file__).parent / "data"
SPECIALTIES = ["AI", "SE", "CS"]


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


# ---------- 3. Moteur d'inférence (chaînage avant) ----------
def is_true(condition, facts: dict, derived: list) -> bool:
    if isinstance(condition, str):
        return condition in derived
    name, minimum = condition
    value = facts[name]
    return value is not None and value >= minimum


def forward_chaining(facts: dict) -> tuple[list[str], list[dict]]:
    derived: list[str] = []
    fired: list[dict] = []
    new_fact = True

    while new_fact:
        new_fact = False
        for rule in RULES:
            if rule["then"] in derived:
                continue
            if all(is_true(c, facts, derived) for c in rule["if"]):
                derived.append(rule["then"])
                fired.append(rule)
                new_fact = True

    return derived, fired


# ---------- 5. Justification ----------
def explain(condition, facts: dict, derived: list) -> str:
    if isinstance(condition, str):
        if condition in derived:
            return f"{condition} [OK]"
        return f"{condition} (non déduit) [X]"

    name, minimum = condition
    value = facts[name]
    if value is None:
        return f"{name} = ? (manquant) [X]"
    if value >= minimum:
        return f"{name} = {value:g} >= {minimum} [OK]"
    return f"{name} = {value:g} < {minimum} [X]"


# ---------- 4. Résultat & Tests ----------
def specialty_status(code: str, derived: list[str]) -> tuple[str, str]:
    if f"Recommended {code}" in derived:
        return "Recommandée", "R"
    if f"Accessible {code}" in derived:
        return "Accessible", "A"
    return "Non accessible", "N"


def main() -> None:
    profiles = load_profiles()
    summary = []
    combinations = set()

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
        combinations.add(combo)
        summary.append((name, letters[0], letters[1], letters[2]))

        print("Justification (règles non déclenchées) :")
        not_fired = [r for r in RULES if r not in fired]
        if not not_fired:
            print("  Toutes les règles sont satisfaites.")
        for rule in not_fired:
            failed = [explain(c, facts, derived) for c in rule["if"] if not is_true(c, facts, derived)]
            print(f"  {rule['id']} -> {' ; '.join(failed)}")

    print("\n==================== TESTS ====================")
    print(f"{'Nom':<12} | AI | SE | CS")
    print("-" * 28)
    for name, ai, se, cs in summary:
        print(f"{name:<12} |  {ai} |  {se} |  {cs}")
    print(f"\nTotal étudiants : {len(summary)}")
    print(f"Combinaisons couvertes : {len(combinations)} / 27")


if __name__ == "__main__":
    main()
