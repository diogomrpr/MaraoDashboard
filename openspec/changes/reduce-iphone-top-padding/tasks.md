# Implementation tasks

## 1. Align the fullscreen page

- [ ] 1.1 Record the implementation starting commit and dirty state. Identify the active fullscreen shell and the leading layout wrappers in the supported HA Sections and Masonry views. Confirm which padding and margins contribute to the first card before editing.
- [ ] 1.2 Gate the flush layout on fullscreen iPhone Companion portrait and a positive locally resolved top inset. Review both layout paths against the computed values below. At zero inset and in landscape, retain the previous view, container and card spacing for the same shortcut visibility. Check the return to that branch on rotation or a positive-to-zero inset change.
- [ ] 1.3 Trace ownership from Marao to native settings and back, including active-view replacement. Verify that exit restores the native header and prior style values and priorities, and return applies the qualifying layout once. Review the existing navbar offset, popup bounds and later card gaps for accidental changes.
- [ ] 1.4 Document the portrait leading-edge exception in the dashboard quality guide. Review an existing realistic page and the Cases view definitions as consumers of the shared shell. Leave their saved cards and order intact.

## 2. Make the existing shortcuts opt-in

- [ ] 2.1 Align the ordinary bootstrap, direct navbar configuration, settings form and applicable editor/schema descriptions on explicit true for each flag. Review omitted, false and true against the existing compiler checks and the v0.23.4 ordinary fixture. Confirm that reading or saving unrelated settings preserves omission and explicit values.
- [ ] 2.2 Keep the enabled row above main-page content on all devices. Trace settings saves on the mounted page from both flags off to both on, then one off, then both off. Confirm one row with the eligible 48px controls, followed by removal of the last row and all its spacing without reloading. Review role and click-time guards and absence of the row on secondary pages.
- [ ] 2.3 Align existing assertions that encode the former default, document both toggles and the two-second Maintenance path in current navigation guidance, and check localized names against the existing EN/PT actions. Build the editable frontend sources with the project's editor build. Review the generated diff and ensure the dashboard format and generated configuration still preserve saved choices.

## 3. Install and hand off

- [ ] 3.1 Review the final implementation against the main/secondary and Sections/Masonry acceptance cases. Batch the final frontend install once through `prepareFrontend()` in `ha-test/prepare-frontend.js` on disposable HA `192.168.0.28`. Confirm the helper's served-asset/readiness result and give Diogo the configured `/marao-dashboard` URL and reload instruction.
- [ ] 3.2 Give Diogo the manual watch list below and identify any device observations still pending. Code review and this handoff are the visual verification scope. Browser automation, screenshot matrices and full suites are outside this change.

### Acceptance checks for code review or disposable HA

Review the mount/removal branch and the scoped style for each layout against these values. The same checks can be read in Safari Web Inspector on the installed disposable dashboard at `192.168.0.28`. Select the active `#view` inside `hui-root`'s shadow root. A document-level selector misses this tree.

| Condition | Expected observation |
| --- | --- |
| Main page with both flags omitted, then with both explicitly false, on any device | With `#view` selected, `$0.querySelector('[data-marao-page-refresh]')` returns `null`. No spacer or row-specific height, margin or padding precedes the content. |
| Fullscreen iPhone Companion portrait, positive inset, initial scroll | With `#view` selected, `getComputedStyle($0).paddingTop` equals the local resolved top safe-area length in CSS pixels. Compare against the winning Marao, HA or browser inset for that view. |
| Card-first Sections and Masonry pages in that context | In each layout select the first visible card in the layout, then its positioning container. `getComputedStyle($0).marginTop` on the card and `getComputedStyle($0).paddingTop` on the container each return `0px`. Check the first card meets the safe boundary when no row or authored header precedes it. |
| Runtime on → off, same page and scroll position | The enabled row precedes the cards. After disabling its last action the selector again returns `null` and the card returns to its original off-state position in the same document. |

### Diogo's iPhone Companion watch list

1. On a notched iPhone with a positive inset, open a card-first main page and a secondary page at the top. With shortcuts off, look for the first card just below the notch/status bar, with no clipping or extra gap. The next card should retain its usual separation.
2. Enable a shortcut in Marao settings. It should appear above the cards. Turn the last one off and watch for its whole row and gap to disappear without reloading.
3. Check familiar spacing in landscape and popup clearance above the floating navbar. Leave for native HA settings and check its header and spacing. Return to portrait Marao and check the flush layout comes back.
