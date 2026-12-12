# Valve card design

## Context

At `47876e5`, the released switch and lock presentations solve different problems. A switch tile can toggle its entity. An Access popup shows the live lock/cover state in its header and uses a strict opening slide and a closing tap. Diogo wants that popup structure for a valve, with deliberate confirmation in **both** directions. HA defines the action bits independently, including STOP (8) and SET_POSITION (4). [Home Assistant valve constants and services](https://raw.githubusercontent.com/home-assistant/core/dev/homeassistant/components/valve/const.py)

## Goals and non-goals

One public template serves native valves and switches explicitly selected as valves. Both use the same presentation and gesture, while the actual entity domain determines capabilities and service calls. The layout fix belongs to every consumer of the shared strict slide. Position control, security classification, arbitrary service configuration, a new overview group and dashboard migration are outside scope.

## Options considered

| Option | Decision |
| --- | --- |
| Add a mode to the Access card | Rejected. Its opener allowlist and explicit close/lock tap protect security actions. A second strict direction would overload those contracts and make a switch's meaning depend on an Access mode. |
| Reuse Switch or Cover / Fan-exhaust unchanged | Rejected. A toggle cannot confirm two directions independently. Cover-backed ventilation uses cover services and may expose position, neither of which fits a native valve. |
| Add `md_valve_card` to the existing renderer | Chosen. An explicit family can derive direction, state and Stop eligibility from the bound entity while sharing the existing popup, gesture, feedback and theme. |

## Decisions

### Authoring, composition and generation

Add Valve to the Python catalog in `custom_components/marao_dashboard/editor.py`, its supported domains, the shipped `frontend/marao-catalog.json` and the derived editor/schema assets. Wire it through `frontend_src/native-card-data.js`, the native card picker/editor and `frontend_src/card-composition.js`. The catalog's normal HA picker adapter delegates to the existing renderer with `type: custom:marao-card`, `template: md_valve_card` and the bound entity. A separately implemented renderer would duplicate the card lifecycle.

Update `generator.py` (`SUPPORTED_DOMAINS`, `DOMAIN_TEMPLATES`, entity and popup assembly), plus the JS defaults in `MaraoSource.js` and `editor-model.js`. When resolving a selected entity, honor an explicit family first. An untemplated valve selects Valve. An ordinary switch keeps its current default even if its name contains “valve”. Preserve explicit Access switches and cover damper defaults. Add domain and action validation to the JS editor/source and Python page-model paths alongside, independently of, their existing Access checks. Raw `custom:marao-card` instances need the same guard at runtime. Restrict Valve to one bound valve or switch and its fixed actions.

Generate or compose the same reachable default popup for the tile, including when a switch explicitly selects Valve. Scope popup identity to the instance using existing composition conventions. Recognize Valve via its owning template and one bound entity, including when all action rows are hidden. Add a valve equivalent of `accessPopupTarget` in `MaraoPopupView.js` and share the header/row rendering in `MaraoCards.js`. Inferring Valve solely from a switch ID could misclassify unrelated popups. Keep the existing Access recognizer and its lock/cover-specific state resolution. Use the Access wrapping title, circular state icon and leading action-icon column, with Open and Close on separate rows and Stop on its own row when available.

### State and action eligibility

Compute one presentation from the latest `hass.states[entity_id]` and connection state for both tile and popup. The table uses the latest HA report on a connected client. Show each native direction only when its bit is set. A switch always supplies both directions.

| Native valve state | Switch state | Icon and theme | Enabled direction | Stop |
| --- | --- | --- | --- | --- |
| Closed | Off | `mdi:valve-closed`, neutral | Open if supported | Hidden |
| Open | On | `mdi:valve-open`, blue | Close if supported | Hidden |
| Opening / closing | — | `mdi:valve`, orange, with distinct motion text | Neither | Visible and enabled only with STOP |
| Unknown / unavailable | Unknown / unavailable | `mdi:valve`, neutral, with distinct problem text | Neither | Hidden |

Missing or zero native feature metadata grants no actions. Check OPEN (1), CLOSE (2) and STOP (8) individually, including STOP alone. Supported slides stay in place but disabled at their matching endpoint and throughout motion. This keeps both directions identifiable without issuing redundant or reversal commands. Ignore `current_position` and SET_POSITION entirely. Missing entities and connection loss take the existing neutral disabled path, hide Stop and invalidate gestures. On reconnect, recalculate controls from the fresh report before accepting input. Apply the existing blue/orange/neutral theme tokens and use localized state text so color is supplementary.

### Dispatch, safety and feedback

Valves are equipment controls outside the Access security family. Both directions use slide confirmation by owner decision. Keep the strict gesture in `MaraoSlideToOpen` in `MaraoRuntimeCore.js`. Its current readiness check and dispatch both call `accessOpenerService`, which accepts opening services only. Give a Valve-owned row a fixed direction and a valve-only resolver used for readiness and again at dispatch. The resolver binds a single target and selects exactly one of `valve.open_valve`, `valve.close_valve`, `switch.turn_on` and `switch.turn_off`. Keep `accessOpenerService`, the Access intent check in `callServiceWithNotification`, and the alarm/PIN branch separate. A Valve direction cannot grant permission to unlock or operate an access cover.

Preserve the measured-handle start, horizontal intent before capture, cancellation, valid release and haptic milestones. On release, re-read target, connection, state and feature bits. Reuse the service outcome path for sending, accepted and failed calls. Keep the initiating slide's identity through HA updates and clear obsolete feedback on target change or removal. Each row owns its slide, avoiding single-element lookups that could send Close through the first Open slider. Service acceptance acknowledges the request only. On rejection show a localized readable error, reset the slide and permit an explicit eligible retry. The Stop button uses the same target/availability recheck, error reporting and authoritative state with one `valve.stop_valve` per eligible tap.

### Half-width labels

In `MaraoRuntimeCore.js` the label centers text across the track with 16 px horizontal padding. The resting thumb occupies 54 px starting 4 px inside it. Reserve its inset, diameter and a visible gap on the label's leading side. Center the text within the remaining width, allow wrapping and grow the track vertically. Keep handle measurement, travel, the fading label and minimum 48 px targets intact. Fix the shared element once. The existing two-column Unlock/Open pair in `ha-test/cases.js` provides the Access comparison alongside Valve. Direct Access aliases, group/native hosts and the alarm disarm slide inherit only this geometry.

QA proposed splitting the shared label repair into its own change. The brief includes the P1 fix with Valve, so the repair stays here. To detect regressions, task 1.3 pins the current Access-card and alarm disarm label/thumb layouts in passing unit tests before anyone edits `MaraoSlideToOpen`. Task 4.1 compares both layouts with those baselines and accepts only differences required by the repair.

## Overlap with open changes

Recommended merge order for reconciling outstanding branches or syncing deltas is the following. Use the working behavior at `47876e5` when reconciling overlapping deltas. Earlier verification records describe their own revisions.

1. [unify-access-card-settings](../unify-access-card-settings/proposal.md) establishes the Access modes and aliases. Preserve their validation and defaults.
2. [align-access-slider-label](../align-access-slider-label/proposal.md) establishes same-row text reflow. Its requirements are already in the mobile baseline. **This change supersedes the older change for delivery of the outstanding P1 overlap fix.** It does not depend on a future merge or archive of that change. Retain its Access requirements and extend them to Valve.
3. [simplify-access-slide-gesture](../simplify-access-slide-gesture/proposal.md) supplies the full-handle, unfilled strict slide and label fade. Base the shared inset on this handle geometry.
4. [improve-access-slide-feedback](../improve-access-slide-feedback/proposal.md) shares the release handler, pending/sent/error states and live popup header with Valve. Reconcile its gesture delta before adding the second row. The current entity-state-actions baseline cancels release above/below the lane. The open feedback delta, the released `MaraoSlideToOpen._end` and the named Access test in `tests/frontend/marao-text-scale.test.js` use the final horizontal thumb position after horizontal intent, even for an above/below release. Use that released gesture for Valve and keep Access behavior intact. Vertical intent before capture still cancels. Alarm-grid disarm keeps its existing lane check. Ownership of the baseline wording stays with the feedback change.
5. [support-exhaust-valve-controls](../support-exhaust-valve-controls/proposal.md) owns fan and non-access cover ventilation, including the damper default and optional cover position. It can land independently of steps 1–4. Retain that domain precedence when combining catalog/default edits.
6. Merge `add-valve-card` last, carrying the shared resting-thumb repair once against the final gesture/feedback styles. If the repair already landed elsewhere, reuse it and verify the half-width case.

## Saved-config compatibility and installation

The `v0.44.0` catalog assigns Switch to switch/input_boolean/scene, Access to its existing opener/security domains and Fan / exhaust valve to fan/cover. It has no Valve entry. The released `ha-test/upgrade/fixtures/namespace-v1-expected.json` contains an explicit raw `md_switch_card` with an authored icon option alongside a foreign raw card. Their expected transformation for this feature is identity. For current generation, an untemplated valve resolves to the new family. A historical area import is different. `generator.py::_explicit_room_membership` filters by `SUPPORTED_DOMAINS` and `MaraoSource.js::explicitMembership` filters by `DOMAIN_TEMPLATES`. Keep historical conversion on the released domain set in both languages, including the derived legacy page defaults. Check one legacy area containing a switch and an unselected valve against the independent expected list containing only the switch. An explicit empty list stays empty. Existing ordinary dashboards remain HA-owned. Preserve explicit templates, aliases, names, options, raw content, order, empty/deleted selections and protected YAML. **No data migration, discovery refill, dashboard-format bump or config-entry version bump is expected.**

During implementation, compare representative old descriptors against their independent expectations and verify the new explicit Valve descriptor round-trips. Keep the existing install preflight and backups for the disposable fixture update. If recovery is needed, restore the matching package and saved test data together. Never rewrite historical fixtures to make a failing comparison pass.

## Translations, documentation, fixtures and tests

Use the existing English and Portuguese locale paths (`pt-PT` resolves through `pt`). Reuse shared Open/Close/Stop and sending/sent/error text where it fits. Localize the family name, summary and header states, picker description, validation messages and action-plus-target names. Direction labels are Open / Close / Stop and Abrir / Fechar / Parar. Document both entity bindings and actual controls in `docs/src/content/docs/cards/valve.mdx` and link it from the card catalog. Distinguish Valve from cover-backed exhaust dampers in the guide.

Define three template valves under `ha-test/` for disposable `192.168.0.28` only. Their reported `supported_features` masks are 0 (no actions), 3 (OPEN+CLOSE) and 11 (OPEN+CLOSE+STOP). Each valve has an independent helper that can set its reported state to `open`, `closed`, `opening` or `closing`. The two motion states allow live checks that the direction slides on masks 3 and 11 are disabled and that only mask 11 offers Stop. If the fixtures cannot expose the required capabilities or motion states, the live Stop checks go on Diogo’s manual watch list. Keep the switch-as-valve helper with no physical output. Include all four entities in the existing Cases gallery and a representative Valve card on a realistic room page of the same dashboard.

Use unit tests with fake service records for gating, Stop, rejected calls and Access regressions. Accept the label repair through layout unit tests and one inspection of the half-width preview. Diogo’s manual-only checks cover cancellation determined by the final horizontal position and the half-width label on a real phone.

## Risks and trade-offs

- Two directions share one gesture implementation. Exercise both service/target pairs for each domain and loss of a required feature before gesture completion to catch stale or swapped dispatch.
- Broadening the Access allowlist would expose a security regression. Use the existing lock/access assertions for successful and cancelled openers, close/lock taps and existing security guards.
- Reserving thumb space reduces text width. Inspect an enlarged or wrapped localized label in a half-width slot, including after reset, and let the track grow.

## Open questions

None.
