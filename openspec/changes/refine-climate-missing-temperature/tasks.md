# Tasks

## 1. Reconcile the reviewed Climate preview

- [x] 1.1 Compare revision 2 of design task `813b7163-3f84-4e03-b4b6-0bcdcd8ba6b0` with the current Climate sources. Verify the patch targets the shared Climate card and its owned details, including group-member instances. Reuse the preview inspection showing the neutral off and normal heating backgrounds alongside the `--` reading.
- [x] 1.2 Reconcile the single switch with the [action scenarios](specs/entity-state-actions/spec.md). Use the existing `tests/frontend/climate-manual.test.js` assertions for deliberate dispatch and partial-stop availability. Cover any remaining gap for native power selection, ambiguous modes or return to automatic control with a focused assertion.
- [x] 1.3 Check the existing fictional missing-reading and partial-output examples against the [card scenarios](specs/card-behaviors/spec.md). Confirm the English and Portuguese descriptions, accessible reading, status text and example switch agree with the documented behavior.

## 2. Apply the authorized revision

- [x] 2.1 Once application is authorized, review the exact patch with `npm run card:apply -- --task four-proposals-20261201 --plan`. Confirm the revision, Climate consumers and selected check match the authorization, and resolve any reported source drift in the preview.
- [x] 2.2 Run `npm run card:apply -- --task four-proposals-20261201`. Confirm the selected check and disposable installation succeed, then hand off the installed Climate example for review.

The combined application rebased the Climate design from task `813b7163-3f84-4e03-b4b6-0bcdcd8ba6b0` revision 21 onto the native-navigation branch. The scoped Climate and native card checks passed. The verified combined package includes the safe Climate countdown example on the disposable dashboard.

## Application evidence, 2026-12-02

Applied with the countdown revision 26 of the original Climate preview, which includes the revision 2 fallback. Confirmed native power, ambiguous HVAC modes, partial manual stop and resumed measurement with the Climate unit checks.
