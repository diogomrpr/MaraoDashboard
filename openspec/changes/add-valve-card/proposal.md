# Valve card

## Why

Marao 0.44.0 supports valves as Schedules targets but has no dedicated card for manually opening and closing one. A switch can power a valve, but its ordinary toggle does not express Open and Close or require the deliberate slide Diogo wants for both directions.

## What Changes

- Add `md_valve_card` to the catalog, editors, validation and generator. Use the existing `custom:marao-card` renderer. Select it automatically for `valve.*` and by explicit choice for `switch.*`.
- Give the card a lock-style details popup with the live valve state in its header and separate Open and Close confirmation slides. For a native valve, a missing or zero feature mask yields a state-only popup. Show each advertised direction, disable the redundant direction at rest and both directions during motion, and offer Stop only during motion with STOP. Switch valves always show both slides, use on/off as open/closed and never offer Stop.
- Show open in blue, closed in neutral and motion in orange, with state text and icons. Unknown and unavailable targets have neutral, disabled controls.
- Fix the half-width label overlap at the shared strict slider. This reaches Valve, Access and other hosts of the same element. Provide English and European Portuguese copy, a card guide, safe Cases and a realistic example.

## Capabilities

### New Capabilities

The existing capabilities below own this feature.

### Modified Capabilities

- `card-behaviors` — valve summary, popup, authoritative state and capability-dependent controls.
- `entity-state-actions` — strict directional dispatch, Stop, acknowledgement, failure and Access compatibility.
- `mobile-theme-layout` — reserve the resting thumb's space for every strict-slide consumer, including half-width valve and Access controls.
- `native-dashboard-editing` — catalog choice, compatible bindings, validation and lossless editing.
- `dashboard-generation` — default native valve mapping, explicit switch choice and preservation of released descriptors.

## Impact

The new family affects native and generated valve cards and explicitly selected switch valves. The shared layout repair reaches lock, access-cover and service-based openers, including inline, popup, group and native hosts, plus the alarm disarm slide. Access close/lock taps and security holds remain regression cases. Fan/cover exhaust controls and ordinary switch cards retain their own selection and dispatch rules.

The planning base is `origin/main` at `47876e5` (package 0.44.0). The released `editor.py` catalog has no `md_valve_card`. In `generator.py`, an explicit page template takes precedence over the domain default, which is currently `md_switch_card` for switches. Adding a template and a default for newly selected valves needs no saved-format migration. Historical room membership is the compatibility constraint. Python’s `_explicit_room_membership` and JavaScript’s `explicitMembership` consult the supported domains during area import. Preserve their released membership rules when extending current defaults. Installation must leave HA-owned dashboards and archived source untouched. Position control, position text, a new Access mode, automatic switch reclassification and physical-device testing are outside scope.
