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


def sum_loads(loads: Sequence[Load], efficiency: float) -> tuple[float, float]:
    """Total load-side active and idle power for a component table."""
    eff = _fraction("Conversion efficiency", efficiency, allow_zero=False)
    active = sum(to_load_side(_non_negative(l.name, l.active_w), l.measured_at, eff) for l in loads)
    idle = sum(to_load_side(_non_negative(l.name, l.idle_w), l.measured_at, eff) for l in loads)
    return active, idle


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


# -------------------------------------------------------------------- CLI

def _example() -> None:
    print("ILLUSTRATIVE EXAMPLE. Not design values.")
    r = runtime(100, 0.8, 0.9, 30, 2, 0.6)
    print(f"  Delivered energy : {r.delivered_wh:.2f} Wh  (100 Wh x 0.8 x 0.9)")
    print(f"  Average load     : {r.average_load_w:.2f} W   (30 W x 0.6 + 2 W x 0.4)")
    print(f"  Estimated runtime: {r.runtime_h:.2f} h")


if __name__ == "__main__":
    _example()
