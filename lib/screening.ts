// General-purpose steady-state screening; not a human thermal model.
export function convection(h: number, area: number, surfaceC: number, ambientC: number): number {
  if (![h,area,surfaceC,ambientC].every(Number.isFinite) || h < 0 || area <= 0) throw new Error("Invalid convection inputs");
  const q = h * area * (surfaceC - ambientC);
  if (!Number.isFinite(q)) throw new Error("Result out of range");
  return q;
}
export function requiredBatteryWh(loadW: number, hours: number, usable: number, efficiency: number): number {
  if (![loadW,hours,usable,efficiency].every(Number.isFinite) || loadW < 0 || hours <= 0 || usable <= 0 || usable > 1 || efficiency <= 0 || efficiency > 1) throw new Error("Invalid battery inputs");
  const energy = loadW * hours / (usable * efficiency);
  if (!Number.isFinite(energy)) throw new Error("Result out of range");
  return energy;
}
