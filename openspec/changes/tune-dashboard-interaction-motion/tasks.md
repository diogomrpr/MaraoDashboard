# Tasks

## 1. Prepare one isolated revision

- [x] 1.1 Record the starting revision, dirty-state snapshot and affected consumers. Open an isolated design revision for the existing `dashboard-motion` example. Verify the running Lights, Energy and Activity preview includes the first motion change and record its task ID and URL.

## 2. Tune route travel

- [x] 2.1 Give the navbar indicator and confirmed incoming view the glide defined in the design. Preserve the existing timings for menus and nested details. In the preview, follow the circle and page through a forward tap and Back at normal speed, checking direction, anchored targets and an exact landing.
- [x] 2.2 Cover a redirected glide in the existing navbar regression, including rapid selection with an equivalent navbar configuration refresh. Verify the indicator continues from its drawn position, a superseded mount does not animate, and Reduced Motion settles immediately. Update the navigation paragraph in the dashboard quality guide to match the observed behavior.

## 3. Confirm the initiating light

- [x] 3.1 Add the shared bulb ring to eligible single-light card and floor-plan toggles. Preserve immediate press, reported tint, contrast handling and direct sliders. Using a fictional light, check one attributed toggle and an ordinary dimmer adjustment, and check the fixed marker stays centered.
- [x] 3.2 Add targeted light assertions for state-first and response-first delivery, duplicate controls, a superseded toggle and failure or absent attribution. Verify the correct initiating control shows at most one ring, Reduced Motion suppresses it, and service and haptic counts are unchanged. Update the light confirmation guidance beside the existing tint behavior.

## 4. Mark a committed chart selection

- [x] 4.1 Unify the cue at the chart’s explicit commit, reuse the retained plot overlay and rebuild the shipped chart. Check tap, horizontal release and visible selection arrows in the existing chart tests. Verify its anchor for a real point, energy interval, measured zero and missing data.
- [x] 4.2 Exercise vertical scroll, cancellation, a second selection, passive redraw and Reduced Motion using the existing scrub checks. Verify direct preview, one committed selection, no extra haptic or dependent read, and a legible static readout. Record the point and interval treatment in the chart guidance.

## 5. Review and promote the revision

- [x] 5.1 Compare the combined Lights, Energy and Activity journey on a phone-sized viewport at normal speed with the previous timing. Review the glide, the bulb confirmation and the selected reading together. Repeat with Reduced Motion and record the reviewed scope and revision for approval.
- [x] 5.2 After approval for this revision, use `npm run card:apply -- --task <id>` to promote the reviewed patch and install it on disposable Home Assistant `192.168.0.28`. Verify its served assets and perform one real same-dashboard page switch and Back to confirm the mount timing. Report the observed result and any outstanding limitation.

## Preview record

The isolated preview `smooth-glide-preview` starts from `8e0b081f` with the first motion revision present. The starting file snapshot is `/private/tmp/marao-glide-tune-start-79c0.json`. The [combined preview](http://localhost:54736/MaraoDashboard/cards/navbar/#design-dashboard-motion) uses fictional data for Lights, Energy and Activity.

Revision 1 passed 59 targeted unit tests. In a 390 CSS pixel mobile Chrome viewport, the page had 5.7 px of travel left at 167 ms. A redirect preserved the circle’s drawn position and Back reversed the page entrance. Toggling showed one local bulb ring, the dimmer tracked its input, and the floor-plan marker retained its center. Selecting an energy bar showed one 280 ms cue with one haptic. The same journey with Reduced Motion gave immediate static results. The real-touch scrub check verified vertical scrolling and a single selection commit.

After user approval, `card:apply` promoted revision 1, passed all 59 selected unit tests and verified installation on disposable Home Assistant `192.168.0.28`. Mobile Chrome loaded the installed package identity. A navbar tap navigated from Rooms to Energy, and browser Back returned to Rooms. Both page entrances matched the mounted view and traveled 24 px in opposite directions over 340 ms. The same navbar controls stayed mounted while the circle glided for 320 ms and settled on the correct icon both times. Navigation sent zero device service calls.
