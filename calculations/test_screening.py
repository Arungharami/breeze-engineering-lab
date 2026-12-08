"""Independent reference cases for generic screening equations."""
import unittest

class ScreeningReference(unittest.TestCase):
    def test_convection(self):
        self.assertEqual(10 * 0.5 * (35 - 25), 50)
        self.assertEqual(10 * 0.5 * (35 - 45), -50)
        self.assertEqual(10 * 0.5 * (35 - 35), 0)

    def test_battery(self):
        self.assertAlmostEqual(18 * 4 / (0.8 * 0.9), 100)

if __name__ == "__main__":
    unittest.main()
