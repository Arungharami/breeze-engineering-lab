# Sensors and control planning

Status: **design specification pending engineering validation.** Thresholds are deliberately left blank until the official brief and cited safety limits are available.

## Purpose of sensing

| Need | Candidate measurement | Used by | Notes |
|---|---|---|---|
| Protect skin from over-cooling or hot surfaces | Temperature at the garment-to-skin interface | FAULT detection, AUTO limits | Limits must come from a cited standard or the brief |
| Confirm cooling is working | Coolant inlet and outlet temperature; air outlet temperature | AUTO control, diagnostics | ΔT and flow give transported heat (ṁ·cp·ΔT) |
| Detect pump or fan failure | Flow sensor, tachometer or motor current | FAULT detection | No flow while commanded on → fault |
| Battery safety and runtime | Cell voltage, current, pack temperature (BMS) | FAULT detection, user status | Protection must work without the microcontroller (hardware BMS) |
| Heat-sink state | Reservoir or radiator temperature | AUTO, runtime estimate | Concept-dependent |
| Ambient conditions (optional) | Ambient temperature and humidity | AUTO feed-forward, logging | Relevant to evaporative and air concepts |

For each selected sensor, record: part, range, accuracy, response time, placement, power draw (add it to the electrical budget), and failure modes.

## Operating states

| State | Behaviour | Enter | Leave |
|---|---|---|---|
| OFF | Actuators off; standby draw only | Power off / long press | Power on → MANUAL |
| MANUAL | Wearer sets level; faults still monitored | Power on; mode button from AUTO | Mode → AUTO; fault → FAULT; power off → OFF |
| AUTO | Controller sets level from sensors within limits | Mode button from MANUAL | Mode → MANUAL; fault → FAULT; power off → OFF |
| FAULT | Safe output; wearer alerted; fault logged | Any detected fault | Fault cleared **and** acknowledged → MANUAL; power off → OFF |

## Fault table (to complete)

| Fault | Detection signal | Threshold | Detection time | Response | Verification |
|---|---|---|---|---|---|
| Skin interface too cold | Interface temperature | _pending_ | _pending_ | Reduce or stop cooling, alert | Calculated → bench test |
| Interface too hot | Interface temperature | _pending_ | _pending_ | Stop heat-pump hot side or the affected actuator, alert | |
| No flow / stalled actuator | Flow or motor current | _pending_ | _pending_ | Stop actuator, alert | |
| Battery over-temperature | BMS temperature | Cell datasheet | — | BMS disconnects; controller alerts | Datasheet + test |
| Battery under-voltage | BMS / ADC | Cell datasheet | — | Controlled shutdown | |
| Sensor out of range or disconnected | Plausibility check | _pending_ | _pending_ | Fall back to MANUAL-safe level or FAULT | |
| Controller hang | Watchdog | _pending_ | — | Reset to safe output | |

## Control approach (AUTO)

Start simple: a bounded proportional or on/off-with-hysteresis controller on one measured variable, with hard output limits. Add complexity only when a calculation or test shows it is needed. Document the setpoint source, limits and the reasoning in the diary.

## User interface

Power button, mode button, a cooling-level control (MANUAL), status indicator (state + battery), and a distinct fault alert (visual plus audible or haptic). All controls must be usable with work gloves. Verify this once the brief defines the use case.
