# Base de règles en logique classique pure (SI ... ALORS ...)
# Format des conditions dans "if" :
#   "Accessible AI"               => fait déjà déduit par une autre règle
#   ("Algorithms", ">=", 10)      => comparaison avec un seuil numérique
#   ("InterestAI", ">", "InterestSE") => comparaison entre deux faits du profil

DOMAIN_CRITERIA = {
    "AI": ("InterestAI", "Mathematics", "AlgorithmicSkill"),
    "SE": ("InterestSE", "Programming", "ProgrammingSkill"),
    "CS": ("InterestCS", "Algorithms", "NetworkSkill"),
}

RULES = [
    # --- 1. Accessibilité (R1 - R3) ---
    {"id": "R1", "if": [("Algorithms", ">=", 10), ("Mathematics", ">=", 10)], "then": "Accessible AI"},
    {"id": "R2", "if": [("Algorithms", ">=", 10), ("Programming", ">=", 10)], "then": "Accessible SE"},
    {"id": "R3", "if": [("Algorithms", ">=", 10), ("NetworkSkill", ">=", 8)], "then": "Accessible CS"},

    # --- 2. Non-accessibilité explicite (R4 - R9, sans négation par échec) ---
    {"id": "R4", "if": [("Algorithms", "<", 10)], "then": "Not accessible AI"},
    {"id": "R5", "if": [("Mathematics", "<", 10)], "then": "Not accessible AI"},
    {"id": "R6", "if": [("Algorithms", "<", 10)], "then": "Not accessible SE"},
    {"id": "R7", "if": [("Programming", "<", 10)], "then": "Not accessible SE"},
    {"id": "R8", "if": [("Algorithms", "<", 10)], "then": "Not accessible CS"},
    {"id": "R9", "if": [("NetworkSkill", "<", 8)], "then": "Not accessible CS"},
]

# --- 3. Dominance par paires : Beats(X, Y) (Intérêt -> Note -> Compétence) ---
for x, (ix, gx, sx) in DOMAIN_CRITERIA.items():
    for y, (iy, gy, sy) in DOMAIN_CRITERIA.items():
        if x == y:
            continue
        RULES.extend([
            {"id": f"B_{x}_{y}_1", "if": [f"Accessible {x}", f"Not accessible {y}"], "then": f"Beats({x}, {y})"},
            {"id": f"B_{x}_{y}_2", "if": [f"Accessible {x}", (ix, ">", iy)], "then": f"Beats({x}, {y})"},
            {"id": f"B_{x}_{y}_3", "if": [f"Accessible {x}", (ix, "==", iy), (gx, ">", gy)], "then": f"Beats({x}, {y})"},
            {"id": f"B_{x}_{y}_4", "if": [f"Accessible {x}", (ix, "==", iy), (gx, "==", gy), (sx, ">", sy)], "then": f"Beats({x}, {y})"},
        ])

# --- 4. Recommandation (R10 - R12) ---
RULES.extend([
    {"id": "R10", "if": ["Accessible AI", "Beats(AI, SE)", "Beats(AI, CS)"], "then": "Recommended AI"},
    {"id": "R11", "if": ["Accessible SE", "Beats(SE, AI)", "Beats(SE, CS)"], "then": "Recommended SE"},
    {"id": "R12", "if": ["Accessible CS", "Beats(CS, AI)", "Beats(CS, SE)"], "then": "Recommended CS"},
])
