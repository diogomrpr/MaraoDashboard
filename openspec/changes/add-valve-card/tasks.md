# Valve card implementation tasks

## 1. Baseline and shared consumers

- [ ] 1.1 Record the apply commit and starting dirty state with `npm run test:affected -- --snapshot /private/tmp/add-valve-card-start.json`. Compare the five related changes against the actual checkout. Identify which P1 styling still needs repair and record the affected Valve, Access and alarm-slide consumers from the design.
- [ ] 1.2 Prepare an isolated real-runtime Valve preview using Access as the reference family. Record the preview revision and the two scopes for review: Valve owns the popup and dispatch behavior, and every strict-slide host receives the resting-thumb layout repair.

## 2. Authoring and generation

- [ ] 2.1 Add `md_valve_card` and the valve domain to the Python editor catalog, shipped catalog, JS defaults, native picker/editor and source/schema validation. Accept a valve or explicitly selected switch, reject incompatible domains and conflicting action overrides, and regenerate derived editor assets. Verify the native editor and Python validator accept both permitted domains, including a valve with no reported features, and reject a cover bound to Valve. Round-trip an explicitly selected switch through a name edit.
- [ ] 2.2 Wire Python generation and JS composition to produce `custom:marao-card` with the Valve template and matching popup. Check an implicit native valve, plain switch and explicitly selected switch valve in the same example. Verify the existing Access-switch and cover-damper choices and an independently specified released raw switch descriptor retain their options, entity and order.
- [ ] 2.3 Preserve the released domain set for historical Python/JS conversions. With a registry containing a switch and a valve in the same area, assert that a legacy room with omitted membership imports only the switch and a room with explicit empty membership stays empty. Compare each conversion with those expected lists.

## 3. Card, controls and localization

- [ ] 3.1 Implement the Valve tile, single live popup header and action rows. Share the Access layout and keep popup targeting specific to the originating card. In the preview, compare reported states with the design's icon/color table, including the two distinct orange motion states and neutral availability states. Confirm a reported position produces no position UI.
- [ ] 3.2 Use a small table of state/feature assertions for direction visibility and enablement. Include missing and zero masks, individual OPEN/CLOSE bits, redundant endpoints, moving with and without STOP, STOP alone, unknown/unavailable and a switch without features. Check that controls update on HA changes.
- [ ] 3.3 Connect both rows to the existing strict slide, with valve-specific live eligibility and fixed services. Wire the Stop tap. Assert exact target, service and count for both directions on each domain and for Stop. Assert zero calls on cancellation, capability loss or disconnect, and one call on service rejection with a readable error, reset, no sent confirmation and HA still reporting the original state. Repeat input during pending feedback and rerender after rejection must leave the count at one. Check a rejected Stop against the same one-call rule. Reuse shared feedback tests for pending and successful acknowledgement.
- [ ] 3.4 Retain the Access service allowlist, strict opener, safe closing tap, hold and alarm disarm paths. Select the existing targeted assertions in `tests/frontend/marao-security.test.js` and `tests/frontend/marao-text-scale.test.js`. Assert initial vertical intent cancels, completed horizontal travel uses the final release position on Access and alarm disarm retains its lane guard. Verify lock unlock/lock, access-cover open/close, open-only cover, Access-switch opener and hold behavior, including zero dispatch after cancellation and rejection of an incompatible service.
- [ ] 3.5 Add English and pt-PT family, state, action, error and accessible labels through the existing locale paths. Verify the catalog and popup use the intended text, including Abrir, Fechar and Parar. Add `docs/src/content/docs/cards/valve.mdx` and its catalog link with fictional native-valve and explicit switch examples, feature gating, motion, Stop and command feedback.

## 4. Shared label repair and safe examples

- [ ] 4.1 Reserve the resting thumb's width and gap in `MaraoRuntimeCore.js` without changing gesture geometry. Inspect one narrow two-column layout in Safari with the existing Access Unlock/Open examples and both Valve directions at the same half width, including a wrapped localized label. Confirm visible separation, vertical centering, complete text and at least 48 by 48 CSS pixels for each track, thumb and the separate Stop button when displayed. The gap must still be visible after reset. Reuse this inspection as the visual evidence.
- [ ] 4.2 Add a disposable template or demo `valve.*` and a harmless `switch.*` helper under `ha-test/`. Add both to the existing Cases gallery and place a representative Valve on a realistic room page under `/marao-dashboard`. Verify fixture entity IDs, the explicit switch template and both example routes in the prepared configuration. Use only disposable `192.168.0.28` for installation or interaction.

## 5. Scoped verification and installation

- [ ] 5.1 Review the actual diff and the `test:affected -- --since /private/tmp/add-valve-card-start.json --tier behavior --component <reviewed IDs> --plan` selection. Map Valve and the existing shared Access consumers in the verification inventory where needed. For the historical membership risk in 2.3, select a focused plan for that conversion path. Run only the small conversion, behavior and Access regression assertions serially and compare their outcomes and the single visual inspection with the delta scenarios.
- [ ] 5.2 Promote the approved preview through `npm run card:apply -- --task <id> --plan` and `npm run card:apply -- --task <id>`, using its review and installation checks. Use the dedicated backend/fixture workflow for files outside the preview promotion scope. Once all changes are present, batch those files and the final frontend through `npm run ha:sync` on disposable `192.168.0.28`. Reuse current frontend assets and batch any required restart once. Verify the final served assets, safe fixture availability, gallery and realistic page, and preserve the user's test configuration and helper state.
- [ ] 5.3 Reconcile the acceptance cases against the final implementation, record actual checks and provide the Cases URL and a short manual watch list. Leave the final changes installed. If installation fails, report **not installed / not ready for test** with the specific blocker.

## 6. Publication (only when requested)

- [ ] 6.1 Before a separately authorized push, tag or release, run `npm run verify:publish` across the whole candidate for affected unit tests only. Additional integration or full testing requires an explicit request.
