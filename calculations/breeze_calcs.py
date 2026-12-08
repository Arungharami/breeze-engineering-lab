"""BREEZE Engineering Lab: reference calculations.

Mirrors lib/calc.ts in the web workspace. Results are first-order ESTIMATES
from simple energy balances. They do not establish physiological safety.

Units are stated in every name: Wh, W, h, kg, kJ/kg, J/(kg*K), K, L/min.
Standard library only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal, Optional, Sequence

MeasuredAt = Literal["load", "battery"]


class InputError(ValueError):
    """Raised when an input is missing, non-finite or out of range."""


def _finite(name: str, v: Optional[float]) -> float:
    if v is None or isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v):
        raise InputError(f"{name} must be a finite number.")
    return float(v)


def _positive(name: str, v: Optional[float]) -> float:
    x = _finite(name, v)
    if x <= 0:
        raise InputError(f"{name} must be greater than 0.")
    return x


def _non_negative(name: str, v: Optional[float]) -> float:
    x = _finite(name, v)
    if x < 0:
        raise InputError(f"{name} must not be negative.")
    return x


def _fraction(name: str, v: Optional[float], allow_zero: bool = True) -> float:
    x = _finite(name, v)
    if x < 0 or x > 1 or (not allow_zero and x == 0):
        raise InputError(f"{name} must be {'between 0 and 1' if allow_zero else 'greater than 0 and at most 1'}.")
    return x


# --------------------------------------------------------------------- power

@dataclass(frozen=True)
class Runtime:
    delivered_wh: float
    average_load_w: float
    runtime_h: float


def runtime(battery_wh: float, usable_fraction: float, efficiency: float,
            active_load_w: float, idle_load_w: float, duty_fraction: float) -> Runtime:
    """Electrical runtime estimate.

    delivered energy [Wh] = capacity [Wh] x usable fraction x conversion efficiency
    average load [W]      = active [W] x duty + idle [W] x (1 - duty)
    runtime [h]           = delivered energy / average load

    Loads must be LOAD-side values (after the converter) so conversion losses
    are applied exactly once. Convert battery-side measurements with to_load_side().
    """
    cap = _positive("Battery capacity", battery_wh)
    usable = _fraction("Usable fraction", usable_fraction, allow_zero=False)
    eff = _fraction("Conversion efficiency", efficiency, allow_zero=False)
    active = _non_negative("Active load", active_load_w)
    idle = _non_negative("Idle load", idle_load_w)
    duty = _fraction("Active duty fraction", duty_fraction)
    delivered = cap * usable * eff
    avg = active * duty + idle * (1 - duty)
    if not avg > 0:
        raise InputError("Average electrical load must be greater than 0 W.")
    return Runtime(delivered, avg, delivered / avg)


def to_load_side(watts: float, measured_at: MeasuredAt, efficiency: float) -> float:
    """A battery-side reading already includes converter loss: load-side = battery-side x efficiency."""
    return watts * efficiency if measured_at == "battery" else watts


@dataclass(frozen=True)
class Load:
    name: str
    active_w: float
    idle_w: float
    measured_at: MeasuredAt = "load"
    duty_fraction: Optional[float] = None  # None = use the global duty


def sum_loads(loads: Sequence[Load], efficiency: float) -> tuple[float, float]:
    """Total load-side active and idle power for a component table."""
    eff = _fraction("Conversion efficiency", efficiency, allow_zero=False)
    active = sum(to_load_side(_non_negative(l.name, l.active_w), l.measured_at, eff) for l in loads)
    idle = sum(to_load_side(_non_negative(l.name, l.idle_w), l.measured_at, eff) for l in loads)
    return active, idle


def average_load_w(loads: Sequence[Load], efficiency: float, global_duty: float) -> float:
    """Load-side average power, each component weighted by its own duty (or the global duty)."""
    eff = _fraction("Conversion efficiency", efficiency, allow_zero=False)
    total = 0.0
    for l in loads:
        d = _fraction(f"{l.name} duty", l.duty_fraction if l.duty_fraction is not None else global_duty)
        a = to_load_side(_non_negative(l.name, l.active_w), l.measured_at, eff)
        i = to_load_side(_non_negative(l.name, l.idle_w), l.measured_at, eff)
        total += a * d + i * (1 - d)
    return total


@dataclass(frozen=True)
class Battery:
    capacity_ah: float
    mass_kg: Optional[float]
    average_current_a: float


def battery_details(battery_wh: float, voltage_v: float, average_load_w: float, efficiency: float,
                    specific_energy_wh_per_kg: Optional[float] = None) -> Battery:
    """Ah = Wh / V; mass = Wh / specific energy; battery current = load-side W / efficiency / V."""
    wh = _positive("Battery capacity", battery_wh)
    v = _finite("Battery voltage", voltage_v)
    if not 1 <= v <= 60:
        raise InputError("Battery voltage must be between 1 and 60 V.")
    eff = _fraction("Conversion efficiency", efficiency, allow_zero=False)
    mass = None
    if specific_energy_wh_per_kg is not None:
        se = _finite("Specific energy", specific_energy_wh_per_kg)
        if not 10 <= se <= 500:
            raise InputError("Specific energy must be between 10 and 500 Wh/kg.")
        mass = wh / se
    return Battery(wh / v, mass, _non_negative("Average load", average_load_w) / eff / v)


# ------------------------------------------------------------------- thermal

@dataclass(frozen=True)
class Storage:
    latent_kj: float
    sensible_kj: float
    usable_kj: float
    usable_wh: float
    duration_h: float


def storage_duration(mass_kg: float, latent_heat_kj_per_kg: float, usable_fraction: float,
                     heat_load_w: float, specific_heat_kj_per_kg_k: Optional[float] = None,
                     sensible_delta_k: Optional[float] = None) -> Storage:
    """Stored cooling energy = m*L + m*cp*dT ; duration = usable energy / heat absorbed (thermal W)."""
    m = _positive("Mass", mass_kg)
    lat = _non_negative("Latent heat", latent_heat_kj_per_kg)
    cp = 0.0 if specific_heat_kj_per_kg_k is None else _non_negative("Specific heat", specific_heat_kj_per_kg_k)
    dt = 0.0 if sensible_delta_k is None else _non_negative("Sensible temperature range", sensible_delta_k)
    u = _fraction("Usable fraction", usable_fraction, allow_zero=False)
    q = _positive("Heat absorbed (load)", heat_load_w)
    latent = m * lat
    sensible = m * cp * dt
    usable = (latent + sensible) * u
    if not usable > 0:
        raise InputError("Stored energy must be greater than 0. Enter latent heat or a sensible range.")
    wh = usable / 3.6
    return Storage(latent, sensible, usable, wh, wh / q)


def liquid_transport_w(flow_l_per_min: float, density_kg_per_m3: float,
                       specific_heat_j_per_kg_k: float, delta_t_k: float) -> float:
    """Thermal power carried by a liquid loop, Q = m_dot * cp * dT [W].

    Transport only: the heat still needs a separate sink or storage mechanism.
    """
    flow = _positive("Flow rate", flow_l_per_min)
    rho = _positive("Density", density_kg_per_m3)
    cp = _positive("Specific heat", specific_heat_j_per_kg_k)
    dt = _positive("Temperature change", delta_t_k)
    m_dot = flow / 1000.0 / 60.0 * rho  # kg/s
    return m_dot * cp * dt


def heat_rejection(extracted_w: float, electrical_w: float) -> tuple[float, float]:
    """Active system energy balance: rejected heat [W thermal] = extracted [W thermal] + electrical input [W].

    Returns (rejected_w, cop).
    """
    q = _non_negative("Heat extracted", extracted_w)
    p = _positive("Electrical input", electrical_w)
    return q + p, q / p


def convection_w(h_w_per_m2_k: float, area_m2: float, surface_c: float, fluid_c: float) -> float:
    """Newton's law of cooling, Q = h*A*(T_surface - T_fluid) [W]; positive = heat leaves the surface."""
    return _positive("h", h_w_per_m2_k) * _positive("Area", area_m2) * (_finite("Ts", surface_c) - _finite("Tf", fluid_c))


def conduction_series_w(area_m2: float, hot_c: float, cold_c: float,
                        layers: Sequence[tuple[float, float]]) -> tuple[float, float]:
    """Plane-wall layers given as (thickness_mm, k_W_per_m_K). Returns (total R [K/W], Q [W])."""
    a = _positive("Area", area_m2)
    if not layers:
        raise InputError("Add at least one layer.")
    r = sum(_positive("Thickness", t) / 1000 / (_positive("k", k) * a) for t, k in layers)
    return r, (_finite("Hot", hot_c) - _finite("Cold", cold_c)) / r


def magnus_hpa(t_c: float, a: float = 6.1094, b: float = 17.625, c: float = 243.04) -> float:
    """Saturation vapour pressure over water, Magnus form [hPa]. Verify coefficients against the cited paper."""
    return a * math.exp(b * t_c / (t_c + c))


def evaporation(rate_g_per_h: float, latent_kj_per_kg: float, surface_c: float, ambient_c: float,
                rh_pct: float, a: float = 6.1094, b: float = 17.625, c: float = 243.04) -> tuple[float, float, float]:
    """Returns (Q [W], vapour pressure difference [hPa], dew point [C]). Magnus coefficients a, b, c as in lib/calc.ts."""
    rate = _non_negative("Evaporation rate", rate_g_per_h)
    hfg = _finite("Latent heat", latent_kj_per_kg)
    if not 1000 <= hfg <= 3000:
        raise InputError("Latent heat of vaporisation must be between 1000 and 3000 kJ/kg.")
    ts = _finite("Wet surface temperature", surface_c)
    ta = _finite("Ambient temperature", ambient_c)
    for name, t in (("Wet surface temperature", ts), ("Ambient temperature", ta)):
        if not -40 <= t <= 60:
            raise InputError(f"{name} must be between -40 and 60 C.")
    rh = _finite("Relative humidity", rh_pct)
    if not 0 < rh <= 100:
        raise InputError("Relative humidity must be greater than 0 and at most 100 %.")
    a, b, c = _positive("Magnus A", a), _positive("Magnus B", b), _positive("Magnus C", c)
    es_s = magnus_hpa(ts, a, b, c)
    e_a = rh / 100 * magnus_hpa(ta, a, b, c)
    g = math.log(e_a / a)
    return rate * hfg / 3600, es_s - e_a, c * g / (b - g)


@dataclass(frozen=True)
class Tec:
    cooling_w: float
    electrical_w: float
    hot_side_w: float
    cop: float
    voltage_v: float


def thermoelectric(seebeck_v_per_k: float, resistance_ohm: float, conductance_w_per_k: float, current_a: float,
                   cold_c: float, hot_c: float, modules: int = 1) -> Tec:
    """Lumped TEC model: Qc = a*I*Tc - I^2*R/2 - K*dT; P = a*I*dT + I^2*R; Qh = Qc + P (Tc in K)."""
    a = _positive("Seebeck", seebeck_v_per_k)
    r = _positive("Resistance", resistance_ohm)
    k = _positive("Conductance", conductance_w_per_k)
    i = _non_negative("Current", current_a)
    n = _positive("Modules", modules)
    dt = _finite("Hot", hot_c) - _finite("Cold", cold_c)
    qc = a * i * (cold_c + 273.15) - 0.5 * i * i * r - k * dt
    p = a * i * dt + i * i * r
    if not p > 0:
        raise InputError("Electrical input must be greater than 0.")
    return Tec(qc * n, p * n, (qc + p) * n, qc / p, a * dt + i * r)


def cooling_demand_w(metabolic_w: float, external_work_w: float, h_w_per_m2_k: float, area_m2: float, skin_c: float,
                     ambient_c: float, radiant_w: float = 0.0, evaporative_loss_w: float = 0.0) -> float:
    """Simplified steady balance (not a physiological model): (M - W) + h*A*(Ta - Ts) + radiant - evaporative."""
    m = _non_negative("Metabolic", metabolic_w)
    w = _non_negative("Work", external_work_w)
    if w > m:
        raise InputError("External work cannot exceed metabolic heat production.")
    return m - w + _non_negative("h", h_w_per_m2_k) * _non_negative("Area", area_m2) * (ambient_c - skin_c) + radiant_w - evaporative_loss_w


@dataclass(frozen=True)
class PipeFlow:
    velocity_m_s: float
    reynolds: float
    regime: str
    friction_factor: float
    pressure_drop_pa: float
    hydraulic_w: float
    pump_electrical_w: float


def pipe_flow(flow_l_per_min: float, inner_diameter_mm: float, length_m: float, density_kg_per_m3: float,
              viscosity_pa_s: float, pump_efficiency: float, minor_loss_k: Optional[float] = None) -> PipeFlow:
    """Darcy-Weisbach pressure drop in a smooth round tube and the pump power to overcome it.

    f = 64/Re (laminar, Re < 2300); f = 0.3164 Re^-0.25 (Blasius, Re >= 4000); transitional uses the larger.
    dp = (f L/D + sum K) rho v^2 / 2 [Pa]; hydraulic W = dp * Q; electrical W = hydraulic / pump efficiency.
    """
    flow = _positive("Flow rate", flow_l_per_min)
    d = _positive("Inner diameter", inner_diameter_mm) / 1000
    length = _positive("Tube length", length_m)
    rho = _positive("Density", density_kg_per_m3)
    mu = _positive("Dynamic viscosity", viscosity_pa_s)
    k = 0.0 if minor_loss_k is None else _non_negative("Minor loss coefficient", minor_loss_k)
    eta = _fraction("Pump efficiency", pump_efficiency, allow_zero=False)
    q = flow / 1000 / 60
    v = q / (math.pi * d * d / 4)
    re = rho * v * d / mu
    lam, blasius = 64 / re, 0.3164 * re ** -0.25
    if re < 2300:
        f, regime = lam, "laminar"
    elif re < 4000:
        f, regime = max(lam, blasius), "transitional"
    else:
        f, regime = blasius, "turbulent"
    dp = (f * length / d + k) * rho * v * v / 2
    hyd = dp * q
    return PipeFlow(v, re, regime, f, dp, hyd, hyd / eta)


def oat_sensitivity(base: dict, keys: Sequence[str], f, fraction: float = 0.2) -> tuple[Optional[float], list[dict]]:
    """One-at-a-time +/- fraction sensitivity, rows sorted by swing (largest first). Mirrors oatSensitivity."""
    def safe(p):
        try:
            return f(p)
        except InputError:
            return None
    rows = []
    for key in keys:
        low = safe({**base, key: base[key] * (1 - fraction)})
        high = safe({**base, key: base[key] * (1 + fraction)})
        rows.append({"key": key, "base": base[key], "low": low, "high": high,
                     "swing": abs(high - low) if low is not None and high is not None else None})
    rows.sort(key=lambda r: -1 if r["swing"] is None else r["swing"], reverse=True)
    return safe(base), rows


def rpn(severity: Optional[int], occurrence: Optional[int], detection: Optional[int]) -> Optional[int]:
    """FMEA risk priority number S*O*D (each 1-10); None if any rating is missing."""
    if None in (severity, occurrence, detection):
        return None
    for v in (severity, occurrence, detection):
        if not (isinstance(v, int) and 1 <= v <= 10):
            raise InputError("Ratings must be whole numbers from 1 to 10.")
    return severity * occurrence * detection


# -------------------------------------------------------------------- CLI

def _example() -> None:
    print("ILLUSTRATIVE EXAMPLE. Not design values.")
    r = runtime(100, 0.8, 0.9, 30, 2, 0.6)
    print(f"  Delivered energy : {r.delivered_wh:.2f} Wh  (100 Wh x 0.8 x 0.9)")
    print(f"  Average load     : {r.average_load_w:.2f} W   (30 W x 0.6 + 2 W x 0.4)")
    print(f"  Estimated runtime: {r.runtime_h:.2f} h")


if __name__ == "__main__":
    _example()
