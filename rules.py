# Chaque règle : SI toutes les conditions sont vraies ALORS on déduit "then".
#   ("Algorithms", 10)  =>  Algorithms >= 10
#   "Accessible AI"     =>  fait déjà déduit par une autre règle

RULES = [
    # --- Accessibilité ---
    {"id": "R1", "if": [("Algorithms", 10), ("Mathematics", 10)], "then": "Accessible AI"},
    {"id": "R2", "if": [("Algorithms", 10), ("Programming", 10)], "then": "Accessible SE"},
    {"id": "R3", "if": [("Algorithms", 10), ("NetworkSkill", 8)], "then": "Accessible CS"},

    # --- Recommandation ---
    {"id": "R4", "if": ["Accessible AI", ("Mathematics", 14), ("AlgorithmicSkill", 14), ("InterestAI", 14)], "then": "Recommended AI"},
    {"id": "R5", "if": ["Accessible SE", ("ProgrammingSkill", 14), ("InterestSE", 14)], "then": "Recommended SE"},
    {"id": "R6", "if": ["Accessible CS", ("NetworkSkill", 14), ("InterestCS", 14)], "then": "Recommended CS"},
]
