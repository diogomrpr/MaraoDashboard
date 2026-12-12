# Valve implementation notes

Started at approved commit `39c3a67` with a clean worktree. The starting snapshot is `/private/tmp/add-valve-card-start.json`.

Acceptance covers native and explicit switch bindings, fixed direction and Stop commands, authoritative state and feedback, preserved historical room membership, and shared thumb clearance. The existing Access modes and aliases, full thumb without track fill, final-horizontal-position release, pending/sent feedback, and cover damper default are present. The P1 gap is the symmetric 16px label padding beside the 54px thumb at a 4px inset. The repair reaches Valve, Access locks, covers and service openers in inline, popup, group and native hosts, and alarm-grid disarm.

## Pre-edit baseline (1.3)

Ran `node --test --test-name-pattern='resting slide' tests/frontend/marao-text-scale.test.js` before editing the runtime. Both tests passed, with zero failures.

- Access resting slide keeps its label beside a centered round thumb
- alarm disarm resting slide keeps its label beside a centered round thumb

Both captured centered, wrapping label text with 16px horizontal padding, a contained 64px minimum track, and a 54px thumb centered vertically and inset 4px from the left. The Access chevron and alarm shield icons were also pinned.

## Implemented and checked offline

- Native valves default to Valve. Ordinary switches retain Switch, and explicit Valve and Access switch choices survive. The native picker, editor, source and Python generator agree on the permitted bindings and fixed actions. The name-edit check preserves the switch binding, layout and opaque options. Python and JavaScript conversion independently verify that an old area import selects only the switch, while an explicit empty room stays empty. Released raw switch and damper choices retain their existing behavior. The saved format and config-entry version remain unchanged.
- The tile opens an entity-specific sheet. Offline checks cover the live state header, separate localized direction labels, fixed native and switch commands, capability changes, Stop while moving, unavailable and disconnected targets, rejection, eligible retry, pending suppression, and late responses. No control reads or displays valve position. Existing Access and alarm checks cover strict opening, cancellation, safe closing taps, holds and the alarm lane guard.
- The shared strict-slide label now reserves 66px on the left. The Access and alarm baselines still pin the thumb, icon, centering, wrap rules and minimum track height. The added 8px gap is verified alongside reset and disabled layout. The measurement of rendered controls on a phone remains pending.
- The Python environment has no stock `template.valve` platform. The disposable fixture uses a local `ValveEntity` platform fed by three independent `input_select` helpers and a separate template switch backed by an `input_boolean`. The static tests confirm the IDs, reported feature masks and all four helper states using Home Assistant's local Python classes. See the [Home Assistant ValveEntity reference](https://contributors.home-assistant.io/core/entities/valve/).

## Pending task items

| Task | Remaining evidence |
| --- | --- |
| 1.2 | Isolated real-runtime preview and preview revision. This session excludes preview servers and browsers. |
| 3.1 | Preview comparison of the implemented tile, live header and state palette. Offline state, targeting and position checks passed. |
| 4.1 | One narrow two-column Safari preview and rendered 48px target measurements. The shared label change and both pre-edit regression baselines were checked offline. |
| 4.2 | Pending .28 install by operator. Confirm the three reported masks and four states on the disposable instance. For both motion states, check disabled Open and Close on masks 3 and 11. Verify that Stop appears only on mask 11 and targets that valve. |
| 5.1 | Visual comparison with the delta scenarios. The actual diff, behavior plan, focused membership plan and scoped unit results were reviewed offline. |
| 5.2 | No preview task was created for promotion. Runtime was implemented directly under the approved OpenSpec scope. Pending .28 install by operator, including the final assets and fixtures. |
| 6.1 | Publication is reserved for the operator. |

The Cases index is `/marao-dashboard/card-test`. The Valve gallery is `/marao-dashboard/card-test-md-valve-card`, with the Utility Water Valve at `/marao-dashboard/utility-room`. The implementation is **not installed / not ready for test** until the operator installs the candidate on the disposable instance.

## Manual watch list (Diogo)

1. Begin an eligible Valve slide, cross the completion range, reverse, and release short. Check that the final horizontal position cancels the command.
2. On a real phone, inspect the resting and reset labels in the narrow Access pair and both Valve directions. Check for complete wording, visible thumb clearance and vertical centering, including on a disabled direction.

## Verification notes

The starting snapshot and focused membership plan cover the historical selection risk. The behavior plan covers Valve and the shared Access, alarm and popup consumers. The unit run excludes the repository's manual-only synthetic camera playback and transport checks. An initial run reached two pytest fixture failures caused by the sandbox denying writes inside the shared virtual environment. The approval request failed to open. The rerun uses a writable temporary copy of the pytest plugin to keep its test configuration outside that environment.

An additional legacy upgrade-inventory test reported an existing catalog mismatch beginning at `md_weather_card`. The mismatch was independently confirmed against the catalog and inventory at `39c3a67`. The Valve-specific inventory entries are checked by the Cases unit test.

Final offline results

- Pre-edit slider baseline, 2 passed and 0 failed.
- Targeted Node suites including Access and Alarm regressions, 233 passed and 0 failed.
- Targeted pytest including the Valve fixture, generation, and historical membership checks, 7 passed and 0 failed.
- Affected unit selector against `origin/main`, 64 checks passed. The unit selector includes two browser cases nested in the navbar test file. They attempted to launch Chrome on the first successful selector run and skipped when Chrome was unavailable. The final rerun excludes both by test name. Python reported 399 passed, 0 failed, and 5 manual-only camera checks deselected.
- `npm run build:hacs`, `npm run check:editor`, strict OpenSpec validation, and `git diff --check` passed. The committed-format `dist/` graph was regenerated in the worktree.
- Task 5.3 is checked for offline reconciliation and the manual watch list only.
