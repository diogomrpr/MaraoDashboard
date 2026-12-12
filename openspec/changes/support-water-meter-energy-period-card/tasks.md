# Implementation tasks

## 1. Capture the electricity baseline

- [ ] 1.1 Record the implementation starting commit, affected Energy period tile/popup and acceptance cases. Capture the dirty state with `npm run test:affected -- --snapshot /private/tmp/water-period-before.json`. Review concurrent edits against the three changes named in the design.
- [ ] 1.2 In the existing frontend and generator unit tests, pin a representative released electricity card and its pre-change outputs with fixed clock, locale, currency and history. Include an ordinary card and generated tile/popup, omitted commodity, grid price fallback and contributor cost rows. Capture the serialized config/output bytes, request payload and rendered values once against the starting revision. Include the omitted-icon fallback `mdi:flash` and an explicitly configured icon. Reuse these expectations for the final compatibility check.

## 2. Carry water settings from authoring to the renderer

- [ ] 2.1 Update catalog, editor labels, native selection, validation and schema for the explicit meter, commodity override, water display choices and finite nonnegative `cost_per_m3`. Use a small table in the existing validation tests for explicit versus inferred commodity, wrong-dimension main meters, mixed lists in both directions and either misplaced rate key even with cost off. Check the reported field or entity, the unchanged saved source on rejection, and a valid volume contributor with a monetary cost entity.
- [ ] 2.2 Align Python page validation and generation, native composition and managed popup options. Rebuild derived assets. Check a generated water tile and sheet use the same selected meter, options and water icon fallback, and a custom icon wins. Use the existing generator test file for the positive case and mixed-unit rejection. Compare the electricity result to the captured expectations from 1.2 with the same serializer and inputs.
- [ ] 2.3 Update the configuration example and settings table in `docs/src/content/docs/cards/energy-period.mdx`. Check the example and field paths against the public native-card configuration, including omitted commodity for automatic detection.

## 3. Calculate and present recorded volume

- [ ] 3.1 Extend the period-card conversion path for m³, L, gal, ft³ and CCF. Request Recorder changes in volume units, associate each series with its actual unit, and convert raw-history samples before calculating deltas. Reuse existing bucket, refresh and cache behavior. Extend the smallest relevant assertions in `tests/frontend/marao-energy-format.test.js` with the delta’s m³/L day/month and bar values, non-metric Auto labels and conversion factors. Check the Recorder unit and raw counter fallback. Reuse existing reset, unavailable and missing-history cases where shared logic covers water. Check that a zero, an empty result, a failed read and an approximate subtotal stay distinct.
- [ ] 3.2 Use the main display unit for contributor quantities, day focus and full-month values. Carry water labels to chart readouts and the accessible legend in English and pt-PT. Extend the existing breakdown assertion with 250 L and 0.75 m³ contributors, checking the same normalized values drive labels and shares.

## 4. Gate and price water costs

- [ ] 4.1 Apply the water cost switch to the tile, sheet and legend, including price requests and dedicated cost sensors. In the existing frontend tests, verify a configured breakdown with cost off emits no cost cell, tariff request or monetary series request, and a dedicated monetary contributor reading wins when cost is on.
- [ ] 4.2 Implement explicit `cost_per_m3` and matching HA water preference fallback. Normalize fixed or entity prices to HA currency/m³ and label estimates in both locales. Resolve the sole-unmatched-source question in the design before implementing that branch. Use one offline price table for an override (including zero), matched fixed and price-entity rates, an unusable or ambiguous tariff, and isolation from grid prices. Check the same 1500 L costs 3 EUR at 2 EUR/m³ in either display unit.
- [ ] 4.3 Document opt-in cost, water tariff fallback and volume breakdowns in the card guide. Reuse safe fictional meters in the existing Energy gallery and realistic-page example where needed to demonstrate this configuration. Check that the copied example uses the documented settings.

## 5. Verify and hand off the implementation

- [ ] 5.1 Review the actual changed hunks. Use `npm run test:affected -- --since /private/tmp/water-period-before.json --tier behavior --component <reviewed IDs> --plan` to confirm scope. Run only the selected targeted assertions serially, including the saved electricity comparison. Use the same evidence for the implementation tasks above. Compare each acceptance case with the changed path and evidence, and identify any behavior left for manual inspection.
- [ ] 5.2 After final implementation edits and essential checks, install once with `npm run ha:sync` on disposable HA `192.168.0.28` only, since generator/backend changes are involved. Confirm the installer reports current assets and readiness, preserve the user's test configuration, and report a failed installation as **not installed / not ready for test**.
- [ ] 5.3 Report the disposable dashboard URL, installation result and checks actually run. Leave a short manual watch list covering tile/popup agreement, interval contributors in L and m³, navigation and opt-in cost at the displayed currency/m³ rate.

## Workflow follow-up

- Before any subsequent push, tag or release, run `npm run verify:publish` for the whole candidate's affected unit tests, serially. Additional integration or full suites require an explicit request.
