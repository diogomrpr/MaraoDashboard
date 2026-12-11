# Implementation tasks

## 1. Align the fullscreen page

- [x] 1.1 Record the implementation starting commit and dirty state. Identify the active fullscreen shell and the leading layout wrappers in the supported HA Sections and Masonry views. Confirm which padding and margins contribute to the first card before editing.
- [x] 1.2 Use one pure predicate of the resolved top inset and active fullscreen view guard. Toggle `data-marao-top-flush` on `#view` from its result and gate all flush CSS on that attribute. Review both layout paths against the computed values below. At zero inset, including after rotation from a positive inset, retain the previous view, container and card spacing for the same shortcut visibility.
- [x] 1.3 Trace ownership from Marao to native settings and back, including active-view replacement. Verify that exit restores the native header and prior style values and priorities, and return applies the qualifying layout once. Review the existing navbar offset, popup bounds and later card gaps for accidental changes.
- [x] 1.4 Document the positive-inset leading-edge exception in the dashboard quality guide. Review an existing realistic page and the Cases view definitions as consumers of the shared shell. Leave their saved cards and order intact.
- [x] 1.5 Add a small unit test of `shouldFlushTop` in the style of `tests/frontend/accessibility-profiles.test.js`. For an active fullscreen view, assert true at 47px and 59px and false at 0px. Assert false for a positive inset when the view is inactive.
- [x] 1.6 Implemented and QA-reviewed leading empty-section collapse, first occupied section spacing and cleanup for both supported Sections markups in fix loops 1–2 (`a14d1e6`).

Implementation started at `07864fed3ddc85a526f764ff1d19c260e8b277e1` with a clean working tree, recorded in `/private/tmp/reduce-iphone-top-padding.json`. The shared fullscreen owner covers generated and ordinary dashboards. Review included the realistic Home page and Cases index and detail definitions. The Sections path uses the outer wrapper and section container, including the first visible section's background wrapper when present. The Masonry path uses the layout host and the first visible card in the first occupied column. Home Assistant's native Sections grid already has zero card top margin and grid container top padding.

## 2. Make the existing shortcuts opt-in

- [x] 2.1 Align the ordinary bootstrap, direct navbar configuration, settings form and applicable editor/schema descriptions on explicit true for each flag. Review omitted, false and true against the existing compiler checks and the v0.23.4 ordinary fixture. Confirm that the settings dialog and each save path write only flags the user changed. Check that saving one toggle or an unrelated field leaves any untouched flag absent or at its original explicit value.
- [x] 2.2 Keep the enabled row above main-page content on all devices. Trace settings saves on the mounted page from both flags off to both on, then one off, then both off. Confirm one row with the eligible 48px controls, followed by removal of the last row and all its spacing without reloading. Review role and click-time guards and absence of the row on secondary pages.
- [x] 2.3 Align existing assertions that encode the former default, document both toggles and the two-second Maintenance path in current navigation guidance, and check localized names against the existing EN/PT actions. Build the editable frontend sources with the project's editor build. Review the generated diff and ensure the dashboard format and generated configuration still preserve saved choices.

## 3. Install and hand off

- [ ] 3.1 Review the final implementation against the main/secondary and Sections/Masonry acceptance cases. Batch the final frontend install once through `prepareFrontend()` in `ha-test/prepare-frontend.js` on disposable HA `192.168.0.28`. Confirm the helper's served-asset/readiness result and give Diogo the configured `/marao-dashboard` URL and reload instruction. **Handled by QA.**
- [x] 3.2 Hand off the computed-style checks below to QA and the iPhone notch alignment check to Diogo. Browser automation, screenshot matrices and full suites are outside this change.

QA owns installation and the Safari computed-style checks below. Diogo owns the iPhone Companion check. Local verification used targeted Node assertions and the HACS build.

### Acceptance checks for code review or disposable HA

After installing, QA can reload `/marao-dashboard` on disposable HA `192.168.0.28` in desktop Safari. In Web Inspector, select the active `#view` inside `hui-root`'s shadow root. Set its local `--marao-safe-area-inset-top` to `47px` and confirm that the shell sets `data-marao-top-flush`. Repeat in Sections and Masonry. Set the override to `0px` in the same view to check restoration, then remove it.

| Condition | Expected observation |
| --- | --- |
| Main page with both flags omitted, then with both explicitly false, on any device | With `#view` selected, `$0.querySelector('[data-marao-page-refresh]')` returns `null`. No spacer or row-specific height, margin or padding precedes the content. |
| Active fullscreen view, positive inset, initial scroll | With `#view` selected, `getComputedStyle($0).paddingTop` equals the local resolved top safe-area length in CSS pixels. Compare against the winning Marao, HA or browser inset for that view. |
| Card-first Sections and Masonry pages in that context | In each layout select the first visible card in the layout, then its positioning container. `getComputedStyle($0).marginTop` on the card and `getComputedStyle($0).paddingTop` on the container each return `0px`. Check the first card meets the safe boundary when no row or authored header precedes it. |
| Runtime on → off, same page and scroll position | The enabled row precedes the cards. After disabling its last action the selector again returns `null` and the card returns to its original off-state position in the same document. |
| Positive inset → zero, then native editing or route exit | At zero the marker is absent and ordinary top spacing returns. Editing or leaving the dashboard restores Home Assistant's header and original view styles. |

### Diogo's iPhone Companion check

On a notched iPhone, open a card-first page at the top with shortcuts off. Confirm by eye that the first card meets the bottom of the notch/status-bar area without clipping or an extra gap.

- [x] Loop 3 (N4): shortcut row flush under the safe area when enabled, ordinary gap to first card; test asserts both gaps (Sections both markups + Masonry)
