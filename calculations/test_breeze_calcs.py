"""Reference cases. Run: python -m unittest discover -s calculations -p "test_*.py" """

import math
import unittest

from breeze_calcs import (InputError, Load, heat_rejection, liquid_transport_w, runtime,
                          storage_duration, sum_loads, to_load_side)


class RuntimeTests(unittest.TestCase):
    def test_illustrative_example(self):
        r = runtime(100, 0.8, 0.9, 30, 2, 0.6)
        self.assertAlmostEqual(r.delivered_wh, 72)
        self.assertAlmostEqual(r.average_load_w, 18.8)
        self.assertEqual(f"{r.runtime_h:.2f}", "3.83")

    def test_invalid_inputs(self):
        base = dict(battery_wh=100, usable_fraction=0.8, efficiency=0.9, active_load_w=30, idle_load_w=2, duty_fraction=0.6)
        for patch in [dict(battery_wh=0), dict(battery_wh=-1), dict(battery_wh=None), dict(battery_wh=math.inf),
                      dict(battery_wh=math.nan), dict(usable_fraction=1.2), dict(usable_fraction=0), dict(efficiency=0),
                      dict(duty_fraction=-0.1), dict(duty_fraction=1.5), dict(active_load_w=-1),
                      dict(active_load_w=0, idle_load_w=0)]:
            with self.subTest(patch=patch), self.assertRaises(InputError):
                runtime(**{**base, **patch})

    def test_battery_side_loss_applied_once(self):
        self.assertAlmostEqual(to_load_side(10, "battery", 0.9), 9)
        a, i = sum_loads([Load("x", 20, 20, "battery")], 0.9)
        self.assertAlmostEqual(runtime(100, 0.8, 0.9, a, i, 0.5).runtime_h, 4)


class ThermalTests(unittest.TestCase):
    def test_storage(self):
        s = storage_duration(1, 200, 1, 100)
        self.assertAlmostEqual(s.usable_wh, 200 / 3.6)
        self.assertAlmostEqual(s.duration_h, 2 / 3.6)
        self.assertAlmostEqual(storage_duration(2, 0, 0.5, 50, 4, 10).usable_kj, 40)
        with self.assertRaises(InputError):
            storage_duration(1, 0, 1, 100)

    def test_liquid(self):
        self.assertAlmostEqual(liquid_transport_w(1, 1000, 4180, 5), 1000 / 60 / 1000 * 4180 * 5)
        with self.assertRaises(InputError):
            liquid_transport_w(1, 1000, 4180, 0)

    def test_rejection(self):
        self.assertEqual(heat_rejection(200, 80), (280, 2.5))
        with self.assertRaises(InputError):
            heat_rejection(200, 0)


if __name__ == "__main__":
    unittest.main()
