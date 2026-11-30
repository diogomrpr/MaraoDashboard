# Design

## Context
See proposal.md. Native Climate delegates to the shared MaraoCards renderer and MaraoClimate helpers. Owned popup composition already clones climate variables. Canonical catalog/editor validation is shared in JavaScript and mirrored by historical Python readers. The current native package does not install an HA backend; adding an implicit integration would be incompatible with that architecture.

## Goals / Non-Goals
Implement the reusable card feature and an optional HA-side reference contract/controller using fictional entities. Keep physical output arbitration server-side. Production adaptation of the household's existing script and entity mappings belongs exclusively to the installer. No new thermostat engine, third-party card, timer or silent sensor-age heuristic. The existing script is not available in this checkout: its real implementation must satisfy the documented adapter contract before any production pilot, without copying private identifiers into the public repository.

## Decisions
### Additive frontend bindings
Use `variables.temperature_entity` (sensor) and `variables.manual_heat_entity` (switch), both optional. Omission preserves released behavior; either selector may be cleared without losing unrelated configuration. No inferred entity discovery. A sensor binding alone can show a missing reading; a switch without the sensor cannot authorize fallback start. Existing explicit custom popup content remains independently authored; automatic/managed details inherit the parent settings through their current ownership rules.

A valid finite raw sensor reading is authoritative, with HA temperature-unit conversion when its unit differs from climate. Never use float(0), cached climate measured values or the pending climate request as fallback. A controller-declared validity flag may invalidate a numeric sensor; its policy lives on the backend. Basic missing/unavailable state is detectable immediately. Silent numeric sensors require an explicitly configured backend freshness policy or a recognized integration availability signal; no guessed battery-report timeout is introduced by the card.

### Version 1 switch contract
The selected switch exposes `marao_manual_heat` attributes as an object:
- `version: 1`, exact `climate_entity`, `temperature_entity`, `temperature_valid` boolean;
- `heat_permitted` boolean, `owner` automatic/manual/transition, `phase` idle/entering/manual/stopping/restoring/interrupted/error;
- `requested` boolean and persisted `previous_mode` heat/off where applicable;
- `outputs`: nonempty list of `{entity_id, state}` where state is on/off/unknown/unavailable; status derived from these confirmed reports, never an optimistic group state;
- optional reported `error` text. Unsupported/malformed/mismatched contracts block start.

The switch state represents the logical request, not physical success. It remains available when some outputs fail so Off can address reachable members. All on => heating confirmed; all off => off confirmed; mixed known values => partial; unavailable members prevent complete confirmation. Frontend start requires connection, available logical switch, no valid reading, positive permission, correct bindings, heat/off-compatible controller state and all outputs available. Stop requires connection and available logical switch, independently of those start predicates. Both recheck at dispatch, use shared haptics/error handling, and never use toggle. No frontend lifecycle can start or recover a zone.

### Backend and existing-script adapter
Provide optional reusable HA reference assets outside the shipped integration, with a zone mapping of logical switch, actual sensor, thermostat, persistent memory helper and physical-output feedback entities. One serialized coordinator is the sole manual writer and the existing climate-control script must reject automatic zone writes whenever memory indicates manual/entering/stopping/restoring ownership. One shared automation handles sensor/output/mode/permission changes and HA startup for configured zones. Per-zone persistent memory uses a restored request boolean plus a versioned text helper recording ownership/phase and previous_mode. Off clears the request immediately before entering the serialized coordinator, so queued recovery can observe cancellation; do not use an ephemeral scene snapshot as restart memory.

On explicit start, validate using fresh backend state, persist heat/off mode and entering ownership first, suspend the thermostat via the existing script and confirm that suspension, then dispatch exactly one manual on request. No blind rollback-to-heat on a failed or uncertain handoff. No duration timer. Duplicate on while already requested is idempotent. Off first cancels the request/persists off intent, then requests physical off for reachable outputs and leaves the thermostat off. Group request acknowledgements do not prove physical success.

Sensor recovery while requested: transition to restoring, request off, wait for confirmed safe output handoff, then restore prior heat/off and release manual ownership. Partial or unavailable outputs retain recovery ownership/error and never activate two controllers. Explicit user off wins over queued recovery; reread persistent state before every restore. Cooling cancels manual heat and never restores heat. Startup/reconciliation may report, cancel, switch off or complete a previously recorded safe recovery, but cannot generate an on command. If outputs are off after an interrupted manual request, expose interrupted state and require a new explicit user request; invalid memory is an error, not a default on request.

### Reusable fictional configuration
```yaml
type: custom:marao-climate-card
entity_id: climate.sample_zone
variables:
  temperature_entity: sensor.sample_zone_temperature
  manual_heat_entity: switch.sample_zone_manual_heat
```
Reference controller maps `climate.sample_zone`, `sensor.sample_zone_temperature`, `input_text.sample_zone_heat_memory`, and `switch.sample_zone_output_a`/`switch.sample_zone_output_b`. These are fictional examples, not a household mapping. Production adapter services must support suspend/confirm, explicit outputs on/off, confirmed per-output feedback and restore heat/off, sharing the same ownership guard as existing automatic thermostat/script writers. Sensor freshness maximum age is an explicit zone policy, not a frontend default; do not equate last_changed with a fresh report.

## Risks / Trade-offs
- Unsafe competing thermostat writes: ownership guard is mandatory in the existing backend script as well as the manual coordinator; do not claim a portable example alone proves the private script has this guard.
- Partial/uncertain output writes: retain confirmed per-output state and an always-reachable logical off path, never fabricate all-on/all-off.
- Startup with missing/corrupt memory: fail closed, preserve recovery information and do not synthesize on.
- Old numeric temperature: explicit backend validity/freshness contract, with no guessed threshold.
- Recovery races with user off/cooling: serialized processing plus fresh stop/request state before restoring.

## Migration Plan
No bulk migration or change to existing saved cards. Optional fields preserve empty/unknown settings. Add compatibility assertions against existing climate/native fixtures without rewriting historical inputs. Keep reference controller/example/fixtures out of shipped frontend data. Use an isolated real-runtime card preview, promote reviewed frontend changes through card:apply, and install only on disposable 192.168.0.28. HA controller fixtures may use existing full-preparation flow only for safe disposable entities, with configuration/helper backups and cleanup. Production installation/actuation remains separate with the installer; rollback restores matching package/configuration and retained per-zone memory, never a stale request as an on command.
