// Rule-based controller SIMULATION. A pure state machine used to explore the
// proposed control logic. Sensor values are simulated, never hardware readings.
// Independent hardware protection (BMS, fuses) is outside this model and must
// act regardless of firmware state.

import type { ControlConfig, ControlState } from "./types.ts";

export interface SimSensors {
  skinC: number;
  ambientC: number;
  rhPct: number;
  batterySocPct: number;
  batteryTempC: number;
  flowOk: boolean;
  sensorOk: boolean;
}

export interface ControllerState {
  mode: ControlState;
  manualLevelPct: number;
  outputPct: number;
  faults: string[];
  log: { t: number; msg: string }[];
  t: number; // simulation step counter
}

export type ControlEvent =
  | { type: "POWER_ON" }
  | { type: "POWER_OFF" }
  | { type: "SET_MODE"; mode: "MANUAL" | "AUTO" | "ECO" }
  | { type: "SET_LEVEL"; pct: number }
  | { type: "ACK_FAULT" }
  | { type: "ESTOP" }
  | { type: "TICK"; sensors: SimSensors };

export const INITIAL_CONTROLLER: ControllerState = { mode: "OFF", manualLevelPct: 50, outputPct: 0, faults: [], log: [], t: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const n = (v: number | null, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);

/** Returns the list of active fault descriptions for these sensor values. */
export function detectFaults(s: SimSensors, c: ControlConfig, outputPct: number): string[] {
  const f: string[] = [];
  if (!s.sensorOk) f.push("Sensor out of range or disconnected");
  if (s.sensorOk && s.skinC < n(c.skinLowC, -Infinity)) f.push("Skin interface below low limit");
  if (s.sensorOk && s.skinC > n(c.skinHighC, Infinity)) f.push("Skin interface above high limit");
  if (s.batteryTempC >= n(c.batteryHighC, Infinity)) f.push("Battery over-temperature");
  if (s.batterySocPct <= n(c.batteryLowPct, -Infinity)) f.push("Battery charge critically low");
  if (!s.flowOk && outputPct > 0) f.push("No flow / actuator stall while commanded on");
  return f;
}

/** Actuator command (0–100 %) for the current mode. */
export function command(mode: ControlState, manualLevelPct: number, s: SimSensors, c: ControlConfig): number {
  if (mode === "MANUAL") return clamp(manualLevelPct, 0, 100);
  if (mode === "AUTO" || mode === "ECO") {
    const level = clamp(n(c.autoGainPctPerK, 0) * (s.skinC - n(c.autoSetpointC, s.skinC)), 0, 100);
    return mode === "ECO" ? Math.min(level, clamp(n(c.ecoMaxLevelPct, 100), 0, 100)) : level;
  }
  return 0; // OFF, FAULT and EMERGENCY_SHUTDOWN: actuators off (safe output assumed; validate per fault)
}

function log(s: ControllerState, msg: string): ControllerState["log"] {
  return [...s.log, { t: s.t, msg }].slice(-60);
}

export function step(state: ControllerState, ev: ControlEvent, cfg: ControlConfig): ControllerState {
  const s = state;
  switch (ev.type) {
    case "ESTOP":
      return s.mode === "EMERGENCY_SHUTDOWN" ? s : { ...s, mode: "EMERGENCY_SHUTDOWN", outputPct: 0, log: log(s, "Emergency stop → EMERGENCY_SHUTDOWN (latched)") };
    case "POWER_OFF":
      return s.mode === "OFF" ? s : { ...s, mode: "OFF", outputPct: 0, faults: [], log: log(s, `Power off (${s.mode} → OFF)`) };
    case "POWER_ON":
      return s.mode === "OFF" ? { ...s, mode: "MANUAL", log: log(s, "Power on → MANUAL") } : s;
    case "SET_MODE":
      if (s.mode === "OFF" || s.mode === "FAULT" || s.mode === "EMERGENCY_SHUTDOWN" || s.mode === ev.mode) return s;
      return { ...s, mode: ev.mode, log: log(s, `${s.mode} → ${ev.mode}`) };
    case "SET_LEVEL":
      return { ...s, manualLevelPct: clamp(ev.pct, 0, 100) };
    case "ACK_FAULT":
      if (s.mode !== "FAULT") return s;
      if (s.faults.length) return { ...s, log: log(s, "Acknowledge refused: fault still active") };
      return { ...s, mode: "MANUAL", log: log(s, "Fault cleared and acknowledged → MANUAL") };
    case "TICK": {
      const t = s.t + 1;
      const next: ControllerState = { ...s, t };
      if (s.mode === "OFF" || s.mode === "EMERGENCY_SHUTDOWN") return { ...next, outputPct: 0 };
      if (ev.sensors.batteryTempC >= n(cfg.batteryShutdownC, Infinity)) {
        return { ...next, mode: "EMERGENCY_SHUTDOWN", outputPct: 0, faults: ["Battery temperature at shutdown threshold"], log: log(next, "Battery temperature at shutdown threshold → EMERGENCY_SHUTDOWN") };
      }
      const faults = detectFaults(ev.sensors, cfg, s.outputPct);
      if (s.mode === "FAULT") return { ...next, faults, outputPct: 0 };
      if (faults.length) return { ...next, mode: "FAULT", faults, outputPct: 0, log: log(next, `${s.mode} → FAULT: ${faults.join("; ")}`) };
      let mode: ControlState = s.mode;
      let l = next.log;
      if (mode === "AUTO" && ev.sensors.batterySocPct <= n(cfg.ecoEnterPct, -Infinity)) {
        mode = "ECO";
        l = log(next, "Battery below ECO threshold: AUTO → ECO");
      }
      return { ...next, mode, faults: [], log: l, outputPct: command(mode, s.manualLevelPct, ev.sensors, cfg) };
    }
  }
}
