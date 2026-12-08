import { test } from "node:test";
import assert from "node:assert/strict";
import { convection, requiredBatteryWh } from "../lib/screening.ts";
test("convection sign and equilibrium", () => {
  assert.equal(convection(10,0.5,35,25),50);
  assert.equal(convection(10,0.5,35,45),-50);
  assert.equal(convection(10,0.5,35,35),0);
});
test("battery sizing reference", () => {
  assert.ok(Math.abs(requiredBatteryWh(18,4,0.8,0.9)-100)<1e-10);
});
test("invalid screening inputs", () => {
  assert.throws(()=>convection(-1,1,35,25));
  assert.throws(()=>convection(1,0,35,25));
  assert.throws(()=>requiredBatteryWh(10,2,0,1));
  assert.throws(()=>requiredBatteryWh(10,2,1,1.1));
  assert.throws(()=>requiredBatteryWh(NaN,2,1,1));
});
