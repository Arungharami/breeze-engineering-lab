"""Reference cases. Run: python -m unittest discover -s calculations -p "test_*.py" """

import math
import unittest

from breeze_calcs import (InputError, Load, average_load_w, battery_details, conduction_series_w, convection_w,
                          cooling_demand_w, evaporation, heat_rejection, liquid_transport_w, magnus_hpa, rpn, runtime,
                          storage_duration, sum_loads, thermoelectric, to_load_side)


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


class PlatformTests(unittest.TestCase):
    """Same hand-computed reference cases as tests/calc.test.ts."""

    def test_per_component_duty(self):
        avg = average_load_w([Load("a", 10, 1, "load", 0.5), Load("b", 4, 4)], 0.9, 0.6)
        self.assertAlmostEqual(avg, 9.5)
        self.assertAlmostEqual(runtime(100, 0.8, 0.9, avg, avg, 1).runtime_h, 72 / 9.5)

    def test_battery(self):
        b = battery_details(100, 14.8, 18.8, 0.9, 200)
        self.assertAlmostEqual(b.capacity_ah, 100 / 14.8)
        self.assertAlmostEqual(b.mass_kg, 0.5)
        self.assertAlmostEqual(b.average_current_a, 18.8 / 0.9 / 14.8)
        with self.assertRaises(InputError):
            battery_details(100, 0, 10, 0.9)

    def test_convection_and_conduction(self):
        self.assertAlmostEqual(convection_w(10, 1.8, 34, 40), -108)
        r, q = conduction_series_w(1, 34, 14, [(2, 0.04), (1, 0.2)])
        self.assertAlmostEqual(r, 0.055)
        self.assertAlmostEqual(q, 20 / 0.055)

    def test_evaporation(self):
        self.assertAlmostEqual(magnus_hpa(0), 6.1094)
        self.assertTrue(23.3 < magnus_hpa(20) < 23.45)
        q, vpd, dew = evaporation(100, 2400, 30, 30, 100)
        self.assertAlmostEqual(q, 100 * 2400 / 3600)
        self.assertAlmostEqual(vpd, 0, places=9)
        self.assertAlmostEqual(dew, 30, places=9)

    def test_tec(self):
        t = thermoelectric(0.05, 2, 0.5, 3, 20, 40, 2)
        self.assertAlmostEqual(t.cooling_w, 2 * 24.9725)
        self.assertAlmostEqual(t.electrical_w, 42)
        self.assertAlmostEqual(t.cop, 24.9725 / 21)
        self.assertAlmostEqual(t.voltage_v, 7)

    def test_demand_and_rpn(self):
        self.assertAlmostEqual(cooling_demand_w(400, 0, 10, 1.8, 34, 40, 50, 200), 358)
        self.assertEqual(rpn(9, 3, 4), 108)
        self.assertIsNone(rpn(9, None, 4))
        with self.assertRaises(InputError):
            rpn(11, 1, 1)


if __name__ == "__main__":
    unittest.main()
