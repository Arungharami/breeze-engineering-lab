"""Reference cases. Run: python -m unittest discover -s calculations -p "test_*.py" """

import math
import unittest

import json
import os

from breeze_calcs import (InputError, Load, average_load_w, battery_details, conduction_series_w, convection_w,
                          cooling_demand_w, evaporation, heat_rejection, liquid_transport_w, magnus_hpa, oat_sensitivity,
                          pipe_flow, rpn, runtime, storage_duration, sum_loads, thermoelectric, to_load_side)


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




# ------------------------------------------------- shared reference cases

def _adapt(fn: str, i: dict) -> dict:
    """Calls the Python mirror with the TS-named inputs and returns TS-named outputs."""
    if fn == "runtime":
        r = runtime(i["batteryWh"], i["usableFraction"], i["efficiency"], i["activeLoadW"], i["idleLoadW"], i["dutyFraction"])
        return dict(deliveredWh=r.delivered_wh, averageLoadW=r.average_load_w, runtimeH=r.runtime_h)
    if fn == "storageDuration":
        r = storage_duration(i["massKg"], i["latentHeatKJkg"], i["usableFraction"], i["heatLoadW"], i["specificHeatKJkgK"], i["sensibleDeltaK"])
        return dict(latentKJ=r.latent_kj, sensibleKJ=r.sensible_kj, usableKJ=r.usable_kj, usableWh=r.usable_wh, durationH=r.duration_h)
    if fn == "liquidTransport":
        q = liquid_transport_w(i["flowLmin"], i["densityKgM3"], i["specificHeatJkgK"], i["deltaTK"])
        return dict(massFlowKgS=i["flowLmin"] / 1000 / 60 * i["densityKgM3"], heatW=q)
    if fn == "heatRejection":
        rej, cop = heat_rejection(i["extractedW"], i["electricalW"])
        return dict(rejectedW=rej, cop=cop)
    if fn == "convection":
        q = convection_w(i["hWm2K"], i["areaM2"], i["surfaceC"], i["fluidC"])
        return dict(heatW=q, resistanceKW=1 / (i["hWm2K"] * i["areaM2"]))
    if fn == "conductionSeries":
        r, q = conduction_series_w(i["areaM2"], i["hotC"], i["coldC"], [(l["thicknessMm"], l["kWmK"]) for l in i["layers"]])
        return dict(totalResistanceKW=r, heatW=q)
    if fn == "thermoelectric":
        t = thermoelectric(i["seebeckVK"], i["resistanceOhm"], i["conductanceWK"], i["currentA"], i["coldC"], i["hotC"], i["modules"])
        return dict(coolingW=t.cooling_w, electricalW=t.electrical_w, hotSideW=t.hot_side_w, cop=t.cop, voltageV=t.voltage_v)
    if fn == "coolingDemand":
        conv = i["hWm2K"] * i["areaM2"] * (i["ambientC"] - i["skinC"])
        d = cooling_demand_w(i["metabolicW"], i["externalWorkW"], i["hWm2K"], i["areaM2"], i["skinC"], i["ambientC"], i["radiantW"], i["evaporativeLossW"])
        return dict(convectiveGainW=conv, demandW=d)
    if fn == "pipeFlow":
        p = pipe_flow(i["flowLmin"], i["innerDiameterMm"], i["lengthM"], i["densityKgM3"], i["viscosityPaS"], i["pumpEfficiency"], i["minorLossK"])
        return dict(velocityMs=p.velocity_m_s, reynolds=p.reynolds, frictionFactor=p.friction_factor, pressureDropPa=p.pressure_drop_pa,
                    hydraulicW=p.hydraulic_w, pumpElectricalW=p.pump_electrical_w)
    raise KeyError(fn)


class ReferenceCaseTests(unittest.TestCase):
    """Same file as tests/reference-cases.test.ts: both implementations must reproduce the hand derivations."""

    def test_reference_cases(self):
        with open(os.path.join(os.path.dirname(__file__), "reference_cases.json"), encoding="utf-8") as fh:
            cases = json.load(fh)["cases"]
        self.assertGreaterEqual(len(cases), 10)
        for c in cases:
            with self.subTest(c["id"]):
                got = _adapt(c["fn"], c["inputs"])
                for k, want in c["expected"].items():
                    self.assertLessEqual(abs(got[k] - want), c["relTol"] * max(1.0, abs(want)), f"{c['id']}.{k}")


class PipeFlowTests(unittest.TestCase):
    base = dict(flow_l_per_min=0.5, inner_diameter_mm=6, length_m=10, density_kg_per_m3=1000, viscosity_pa_s=0.001, pump_efficiency=0.5)

    def test_regimes(self):
        self.assertEqual(pipe_flow(**self.base).regime, "laminar")
        tr = pipe_flow(**{**self.base, "flow_l_per_min": 1})
        self.assertEqual(tr.regime, "transitional")
        self.assertEqual(tr.friction_factor, max(64 / tr.reynolds, 0.3164 * tr.reynolds ** -0.25))
        self.assertEqual(pipe_flow(**{**self.base, "flow_l_per_min": 3, "inner_diameter_mm": 4}).regime, "turbulent")

    def test_invalid(self):
        for patch in [dict(flow_l_per_min=0), dict(inner_diameter_mm=-1), dict(viscosity_pa_s=None), dict(pump_efficiency=0),
                      dict(pump_efficiency=1.2), dict(minor_loss_k=-1), dict(length_m=math.inf)]:
            with self.subTest(patch=patch), self.assertRaises(InputError):
                pipe_flow(**{**self.base, **patch})


class SensitivityTests(unittest.TestCase):
    def test_runtime_tornado_order_matches_ts(self):
        base = dict(battery_wh=100, usable_fraction=0.8, efficiency=0.9, active_load_w=30, idle_load_w=2, duty_fraction=0.6)
        value, rows = oat_sensitivity(base, ["battery_wh", "active_load_w", "idle_load_w", "usable_fraction"],
                                      lambda p: runtime(**p).runtime_h, 0.2)
        self.assertAlmostEqual(value, 72 / 18.8)
        self.assertEqual(rows[-1]["key"], "idle_load_w")
        _, rows2 = oat_sensitivity({**base, "usable_fraction": 0.9}, ["usable_fraction", "idle_load_w"], lambda p: runtime(**p).runtime_h, 0.2)
        self.assertEqual(rows2[1]["key"], "usable_fraction")
        self.assertIsNone(rows2[1]["high"])


class EvaporationParityTests(unittest.TestCase):
    def test_magnus_coefficients_and_range_checks(self):
        q1 = evaporation(100, 2400, 30, 25, 50)
        q2 = evaporation(100, 2400, 30, 25, 50, 6.1094, 17.625, 243.04)
        self.assertEqual(q1, q2)
        with self.assertRaises(InputError):
            evaporation(100, 2400, 70, 25, 50)

if __name__ == "__main__":
    unittest.main()
