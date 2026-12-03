import unittest

from classical_engine import ClassicalLogicEngine
from main import build_facts, load_json
from rules import RULES


class ClassicalLogicEngineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        profiles = load_json("profiles.json")
        cls.facts_by_student = build_facts(profiles)
        cls.engine = ClassicalLogicEngine()

    def evaluate(self, student_name: str):
        return self.engine.evaluate(self.facts_by_student[student_name])

    def test_all_profiles_produce_deterministic_traceable_results(self) -> None:
        self.assertEqual(len(self.facts_by_student), 28)
        for name, facts in self.facts_by_student.items():
            with self.subTest(student=name):
                result = self.engine.evaluate(facts)
                self.assertEqual(len(result.specialties), 3)
                self.assertTrue(
                    all(trace.rule_id in RULES for trace in result.rule_trace)
                )
                self.assertEqual(
                    result,
                    self.engine.evaluate(facts),
                )

    def test_specialty_profiles_and_all_rounder(self) -> None:
        meriem = self.evaluate("Meriem")
        self.assertEqual(meriem.specialty("AI").access_status, "accessible")
        self.assertEqual(meriem.specialty("AI").recommendation_status, "recommended")
        self.assertEqual(meriem.specialty("SE").access_status, "not_accessible")

        farid = self.evaluate("Farid")
        self.assertEqual(farid.specialty("SE").access_status, "accessible")
        self.assertEqual(farid.specialty("SE").recommendation_status, "recommended")

        imane = self.evaluate("Imane")
        self.assertEqual(imane.specialty("CS").access_status, "accessible")
        self.assertEqual(imane.specialty("CS").recommendation_status, "recommended")

        yasmine = self.evaluate("Yasmine")
        self.assertTrue(
            all(item.access_status == "accessible" for item in yasmine.specialties)
        )
        self.assertTrue(
            all(item.recommendation_status == "recommended" for item in yasmine.specialties)
        )

    def test_exact_and_just_below_thresholds(self) -> None:
        exact = self.evaluate("Walid")
        self.assertTrue(
            all(item.access_status == "accessible" for item in exact.specialties)
        )
        self.assertTrue(
            all(item.recommendation_status == "not_derived" for item in exact.specialties)
        )

        below = self.evaluate("Nadia")
        self.assertTrue(
            all(item.access_status == "not_accessible" for item in below.specialties)
        )
        self.assertIn("R10", {trace.rule_id for trace in below.rule_trace})
        self.assertIn("R12", {trace.rule_id for trace in below.rule_trace})
        self.assertIn("R14", {trace.rule_id for trace in below.rule_trace})

    def test_unknown_values_remain_unknown_without_erasing_known_results(self) -> None:
        dounia = self.evaluate("Dounia")
        self.assertEqual(dounia.specialty("AI").access_status, "unknown")
        self.assertEqual(dounia.specialty("SE").access_status, "accessible")
        self.assertEqual(dounia.specialty("CS").access_status, "accessible")
        self.assertTrue(dounia.specialty("AI").access_unknowns)

        amal = self.evaluate("Amal")
        self.assertTrue(
            all(item.access_status == "unknown" for item in amal.specialties)
        )

        tarek = self.evaluate("Tarek")
        self.assertEqual(tarek.specialty("AI").access_status, "not_accessible")
        self.assertEqual(tarek.specialty("SE").access_status, "not_accessible")
        self.assertEqual(tarek.specialty("CS").access_status, "unknown")

    def test_missing_recommendation_input_is_not_treated_as_low_interest(self) -> None:
        rania = self.evaluate("Rania")
        self.assertEqual(rania.specialty("AI").access_status, "accessible")
        self.assertEqual(rania.specialty("AI").recommendation_status, "unknown")
        self.assertTrue(rania.specialty("AI").recommendation_unknowns)

    def test_trace_explains_derived_premises(self) -> None:
        result = self.evaluate("Yasmine")
        ai_recommendation = next(
            trace for trace in result.rule_trace if trace.rule_id == "R4"
        )
        self.assertIn("Accessible AI (derived by R1)", ai_recommendation.premises)
        self.assertIn("Recommended AI", result.derived_facts)

    def test_rejects_invalid_fact_values_and_names(self) -> None:
        with self.assertRaisesRegex(ValueError, "finite number from 0 to 20"):
            self.engine.evaluate({"Algorithms": 21})
        with self.assertRaisesRegex(ValueError, "Unknown fact keys"):
            self.engine.evaluate({"UnknownCriterion": 10})
        with self.assertRaisesRegex(ValueError, "unknown criterion GPA"):
            ClassicalLogicEngine({**RULES, "R16": "GPA >= 10 => Extra conclusion"})

    def test_absent_facts_leave_access_undetermined(self) -> None:
        result = self.engine.evaluate({})
        self.assertEqual(len(result.missing_facts), 10)
        self.assertTrue(
            all(item.access_status == "unknown" for item in result.specialties)
        )
        self.assertFalse(result.rule_trace)


if __name__ == "__main__":
    unittest.main()
