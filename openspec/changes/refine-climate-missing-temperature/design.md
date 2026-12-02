# Design

## Context

The existing Climate layout already positions a large measurement beside a vertical target selector. The manual fallback currently takes a separate rendering path in `MaraoCards.js`. The isolated preview at revision 2 demonstrates the missing reading in the regular layout and the same heating background as a working thermostat.

## Goals / Non-Goals

Keep the change within Climate’s shared renderer and state model. The same renderer serves native cards, generated cards, Climate group members and owned details. The shared numeric stepper also serves Number and Wallbox, so it remains outside the edit. The logical heating controller continues to own permissions, output confirmation and recovery.

## Decisions

1. **Keep one readings layout.** Use the existing title, measured value, humidity and activity slots. Substitute the literal `--` with an English or Portuguese accessible description when the reading is missing. Place the vertical power switch in the existing target slot, preserving its touch area and the layout’s intrinsic height. A separate fallback panel would duplicate the layout and drift as the working card evolves.
2. **Choose color from the source that owns the output.** For manual heating, pass confirmed on or off into the existing Climate palette. Partial or unconfirmed reports use the neutral surface and retain their status text. For an unbound thermostat, use its reported HVAC mode. This lets a controller report heating off even while the thermostat retains its previous heat mode.
3. **Resolve one explicit action at activation.** Use the manual controller’s existing command guards and service-error reporting. For an unbound thermostat, use native directional power when advertised, then an unambiguous supported HVAC mode. Reading recovery can precede controller handoff. Keep stop available through that interval and switch back to numeric targets when handoff finishes.
4. **Preserve authoring and saved data.** The renderer consumes existing bindings, including omitted values. Native editors, validation, the generator and historical conversion need no new fields or defaults. Use the existing fictional missing-reading and partial-output gallery examples and their simulator to demonstrate both colors.

## Risks / Trade-offs

- **A service call succeeds before the equipment responds.** Drive the activity text and background from the next output report. A disagreement remains visible and the user can still stop reachable outputs.
- **The thermostat has several plausible On modes.** Disable an ambiguous On action. An explicitly advertised power service lets the thermostat select its own mode.

## Migration Plan

Apply this delta after `add-climate-manual-heating` when synchronizing the specifications. That change introduces the “Authoritative temperature and manual fallback” requirement modified here. Dashboard JSON and controller metadata require no migration. Once the design is authorized for application, promote the reviewed Climate preview using the repository’s card application command.
