# Proposal

## Why
A battery temperature sensor can stop reporting while a climate entity retains its last measured temperature. The existing card can therefore imply that closed-loop heating remains usable. Users need explicit, deliberate zone heating without a temperature reading, with backend ownership and recovery that do not depend on a browser staying open.

## What Changes
- Add two optional Climate editor bindings: the actual temperature sensor and a zone logical manual-heating switch. A valid reading keeps existing controls; a missing/invalid/controller-declared stale reading shows “Sem leitura de temperatura” / “No temperature reading” instead of the retained climate measurement.
- In that state, card and owned popup show confirmed output status and explicit Heat on / Off buttons. Only user activation sends switch.turn_on / switch.turn_off. Never toggle, automatically start, or infer output confirmation from request acceptance.
- Define a versioned HA contract for permission, freshness, confirmed per-output availability/state, ownership, request/recovery phase and errors. Partial groups remain distinct; Off is available when the logical controller is connected, even if some physical outputs are unavailable.
- Supply a reusable, fictional HA reference controller/package and an existing-script adapter contract: one serialized controller, logical switch, persistent memory per zone and one shared reconciliation automation. Manual heating has no timer. Capture prior heat/off; stop leaves the zone off; sensor recovery while manual remains requested restores the prior mode without a browser; cooling ends the heat request; startup reconciles physical state without replaying an on command.
- Preserve cards with no new bindings and all existing state, safety, pending-target, editor and popup contracts. No new Python integration requirement for the native frontend package.

## Capabilities
### New Capabilities
- `manual-zone-heating`: HA-side manual request ownership, persistent recovery and confirmed output feedback through a logical zone switch.
### Modified Capabilities
- `card-behaviors`: optional authoritative temperature binding and manual fallback in Climate cards and owned details.
- `entity-state-actions`: explicit fail-closed manual start and independently reachable stop with partial feedback.

## Impact
Shared runtime `MaraoClimate.js` / `MaraoCards.js`, native editor/catalog/model and historical validation, shared popup composition, EN/PT labels, documentation/examples and scoped regression checks. Source baseline fa71c7a33798b32480eab41bfad6f038e8b1ebf9; starting dirty snapshot /private/tmp/manual-heat-baseline.json. Existing unrelated work remains untouched.

Additive optional configuration; no automatic data migration or discovery, no real household identifiers, no new third-party cards. Reference HA assets live outside the shipped integration, with fake fixtures in ha-test. Installation and verification are limited to disposable 192.168.0.28 and safe outputs. The installer owns production script adaptation, installation and physical actuation. The installer must confirm each output mapping before use.
