---
title: Dashboard quality contract
layout: page
parent: Development
nav_order: 3
---

# Dashboard quality contract

This guide explains the binding rules in the repository's root
`AGENTS.md`. The root contract wins if wording here ever diverges. These
requirements apply to both new and existing Marao behavior.

Read sections relevant to the affected path rather than this entire guide for
every task. All applicable requirements still bind. The
[Codex workflow](https://github.com/diogomrpr/MaraoDashboard/blob/main/openspec/README.md#codex-workflow-and-project-skills)
routes small repairs, substantial changes and project skills.

## Product boundary

Marao Dashboard is a complete, mobile Home Assistant dashboard product. It
includes the frontend package, native card editors, historical conversion,
project-owned cards, floating navbar, popovers, theme, scoped shell, documentation
and safe card gallery. Home Assistant owns ordinary dashboard editing and storage. Camera support is one feature of that product.

Keep the runtime self-contained:

- Prefer Home Assistant and browser-native capabilities.
- Ship only Marao-owned frontend code.
- Do not bundle, fork, install, update, remove, or require third-party
  Lovelace cards.
- Keep frontend resources under Marao's namespaced integration paths and let
  the integration register them.
- Keep builder fields, validation, generated YAML, reusable templates, runtime
  behavior, translations, documentation, and gallery examples in sync.
- Preserve hand-written YAML inside the generator's protected custom regions.
- Preserve Marao's project identity. The README's single `Inspired by`
  attribution is the only permitted prior-project reference; do not repeat its
  name elsewhere.

When a behavior is shared, implement it once in the shared component. A card
variant must not acquire its own copy of slider, numeric-input, popup, state,
or action logic.

## Safe development environment

Agents may deploy and test only against the disposable local Home Assistant at
`192.168.0.28`. Portable developer tooling accepts other explicitly disposable
targets, but that does not change the agent restriction. The URL, administrator
long-lived token, disposable acknowledgement, and SSH configuration belong in
ignored `ha-test/local.json`; private keys and generated reports stay ignored.

Never:

- point sync, browser, accessibility, or end-to-end tests at a live or
  production Home Assistant instance;
- use a real household instance merely to inspect entities or integrations;
- actuate a real lock, exterior door, gate, garage door, alarm, security
  control, camera privacy control, valve, or other safety-relevant device;
- commit tokens, passwords, alarm codes, camera credentials, private entity
  data, internal secrets, or secret-bearing screenshots, traces, and logs.

Use the **Cases** view at `/marao-dashboard/card-test` and its fake/template
helpers for interaction tests. The disposable instance must expose only one
Marao Lovelace dashboard; its realistic pages and Cases view share that root.
The gallery must contain every supported Marao card/template and every
materially distinct state, action, option shape, and popup variant, including
both single-mode and multi-mode climate examples. Add a safe helper whenever a
supported state, action, or history shape cannot currently be exercised there,
and keep a representative card on its realistic generated page. Equivalent
custom labels, colors, and numeric values do not require a Cartesian set of
duplicates.

## Working loop

### Before editing

1. Read the applicable repository instructions and the affected implementation,
   generator, template, documentation, and tests.
2. Establish only the visual baseline needed to understand the affected card or
   flow; an already observed defect does not require a duplicate browser visit.
3. Identify the shared root of the behavior, its generated consumers, and the
   safest gallery entity for interaction.
4. Record the affected-card set: direct cards plus every consumer of a changed
   shared component, template, token, or layout rule. Record an empty set when
   the change cannot affect card rendering.
5. Group related queued tasks into one coherent implementation batch and combine
   their affected-card sets.
6. Capture a private task snapshot before editing, including pre-existing dirty
   content. Select subsequent changes with `--since`; review concurrent file/hunk
   ownership and disclose any reviewed `--file` exclusions. A starting commit alone
   does not distinguish unrelated unfinished work from this task.

Do not require a full device matrix or a formal defect ledger for a small
iteration. Establish only the baseline needed to understand the affected
behavior.

### Upgrade compatibility

Before changing saved JSON, defaults, generated component contracts or APIs,
inspect supported released inputs and record a preservation decision or explicit
versioned conversion. Keep dashboard format separate from package and HA entry
versions. Preserve deletions, empty selections, order, unknown fields, raw cards,
protected YAML and unrelated HA configuration; a starter reset is not migration.

All configuration entry points must share conversion/validation. Read-only
previews and dry runs cannot persist it. Back up exact prior data and affected
owned state, preflight/stage writes, replace files atomically and retain recovery
data through failure/interruption. Protect concurrent unrelated edits and report
rollback failures. Keep archives immutable and preflight restore compatibility.
Downgrades restore matching package assets and saved data together.

Maintain provenance-backed historical fixtures, independent expected JSON and
feature-to-assertion coverage. Use focused migration checks during development.
Integration and preserved-install checks belong to development when needed for
changed data or recovery paths. Releases reuse that testing and run affected unit
tests only. Do not require fresh browser, mobile or upgrade reports at release.
Run additional integration/full tests only when explicitly requested by the user.
`verify:release` without a supplied upgrade report uses the unit-only gate; report
validation remains available as an explicit opt-in.
See [focused testing](focused-testing.md) for commands and evidence contracts.

### During iteration

The repository contract's **Verification policy: minimal by default** takes
precedence over detailed coverage lists in this guide. Make the smallest shared
root change and keep the affected builder, generator and runtime aligned.
Use the smallest check that demonstrates the requested result. Visual-only edits
need code review and a short manual watch list; browser inspection is optional.
For nontrivial logic, prefer one existing targeted test or assertion. A camera
stream playing is enough for ordinary playback acceptance.

The user handles routine visual and real-device testing. Do not automatically
create browser scripts, fixtures, screenshots, timing studies or layout/theme/text
matrices. Expand only for an explicit request, a reported/observed defect, or a
concrete security, data-loss, migration or recovery risk. Name that reason and
check only the affected path.

### Development inspection and stopping condition

If an agent browser check is needed, use `ha:preview -- --component <ids> --watch`
on disposable HA `192.168.0.28`. Use one representative existing case, current
assets and the requested interaction. Extra layouts or themes need a concrete
reason. Do not repeat a working check for reassurance.

Stop when the requested behavior works, essential checks pass and all applicable
final changes are installed on disposable HA `192.168.0.28`. Installation is
mandatory even when the user handles visual testing. Batch edits and use one final
sync through the [fastest compatible path](local-development.md#install-before-handing-off),
without a mandatory extra browser visit. If installation fails, say not installed
and not ready for test; do not claim done. Instruction-only edits need no sync.
If the user takes over testing, finish installation and cleanup, then hand off. Leave
successful assets installed; restore temporary safe helpers and recover failed
operations. Report observed failures honestly and fix relevant defects at their
source; never suppress them or claim unchecked behavior passed.

### Test timing

For deliberately selected automated coverage, batch related implementation and
select `test:affected -- --since <snapshot> --tier <visual|behavior|focused>` with
reviewed shared-component scope. Existing
invocations without a tier retain focused coverage. Run selected checks serially;
parallel execution and `test:full` require explicit requests. Broad regression
belongs in the explicitly requested pre-release campaign, not ordinary development.
No normal hook or automatic CI starts the full suite or complete mobile matrix.
See [focused testing](focused-testing.md) for commands and tier boundaries.

Run `npm run verify:publish` before pushes/tags/releases: affected unit tests
only, across the whole candidate, plus applicable exact-commit Tests/hassfest/HACS
validation. Automatic Tests CI and version hooks also select unit tests only.
Reuse integration results from development. Browser, camera, geometry, mobile and
preserved-install checks require an explicit user request at release. Known
relevant failures still block publication; skipped checks must be reported honestly.

### Reporting

For routine work, report the user-visible result, the checks actually performed,
whether it was deployed locally, and a short feature-specific manual watch list. Use a detailed device/test/restart/limitation report only
for release work, final stabilization, or a material security/safety change.

## Mobile information hierarchy

Mobile is the sole acceptance target. Preserve useful wider-screen behavior,
but do not trade mobile clarity or touch ergonomics for desktop density.

The main flow should:

1. Show urgent configured exceptions when they are abnormal.
2. Show the normal home summary and frequently used safe actions.
3. Organize controls by user task, floor, or room.
4. Put detailed history, configuration, and diagnostics behind progressive
   disclosure.

Do not force a permanent security-first layout. Security, alarm, climate,
lighting, or unavailable-device status becomes prominent when configured and
actionable. Avoid duplicating an entity unless one placement is a clearly
identified summary and the other is its detailed control.

Keep common safe actions within one or two interactions. Safety gestures may
deliberately take longer. Always show the authoritative current state beside
the action it affects.

## Responsive layout and typography

### Viewport behavior

- Support a 320 CSS-pixel-wide viewport without horizontal page scrolling.
- Derive each card footprint from its configured content and responsive typography.
  Keep that footprint through loading, state changes, errors and recovery. Reserve
  useful control/reading slots; replace details rather than appending feedback rows.
- Let configured titles and action labels wrap. Keep changing readings and secondary
  metadata in compact slots. Show short error labels with full details on tap.
  Access labels wrap beside the vertically centered resting thumb, including in
  narrow tracks. Let the track grow; never stack the label above the thumb.
- Light, fan, cover and strict access-opener cards keep their visible icon beside
  the title in one header row, including variants with disabled or unsupported
  sliders. Titles wrap in the available width; states, problems and sliders stay
  below. Hidden titles/icons and icon-only intent remain respected.
- The Wallbox maximum-current card uses the approved large current reading above
  its optional title, with the shared up/down buttons in a vertical pill at right.
  Keep the default background neutral; preserve configured shortcuts and use
  their positional colors only for the shortcut matching the reported value.
  Unselected shortcuts stay neutral, with the selected outline and semantic
  pressed state retained as additional cues.
- Give other visible Marao card titles the full content width in their first row.
  Compact climate titles/readings instead sit beside their right-hand target selector.
  Put other icons, readings and controls below full-width titles, including Wallbox
  shortcuts and separate history, energy and camera-event headers.
  Media app shortcuts use full-card square logos without a visible title; keep
  the configured app name as the button’s semantic label. Use an icon and the
  information button for problem states; keep the reason in accessible text and
  tap-to-read details without a background caption.
  Preserve intentionally hidden titles and centered icon-only controls.
- Secondary, nonessential metadata may use an ellipsis.
- Reflow multi-column content before controls become cramped.
- Keep pages vertically scrollable and leave enough content space for the
  floating navbar.
- Equal-height cards keep titles at the top and their bottom artwork and controls
  at the bottom. Stretch the content area with the card and leave surplus height
  between those sections; preserve intentionally centered icon-only/app layouts.
- Retain native card surfaces across state updates and reserve icons' declared
  dimensions while they render, so updates do not collapse or clamp the page.
- Keep card content mounted when unrelated entities update, so a refresh does
  not replace elements under an active scrolling finger. Refresh immediately
  when the card's own entities, action targets or connection state change.
  Fresh state reports that leave visible content and action bindings unchanged
  also retain that content; they must not rebuild tall cards or duplicate listeners.
- Avoid nested scrolling except inside a bounded popup.

Resolve each safe edge from the Marao development override, inherited
Home Assistant `--safe-area-inset-*`, then browser `env(safe-area-inset-*, 0px)`.
For fullscreen top clearance, consult `--app-safe-area-inset-top` before the
browser fallback. An explicit local zero remains authoritative. At a positive
effective top inset, the active fullscreen page uses exactly that inset once.
Remove only the leading Sections or Masonry spacing so a card-first layout meets
the safe-area boundary. Preserve ordinary spacing at zero inset, authored headers
and in-flow shortcuts, and the gaps between subsequent cards. Restore owned
styles and priorities on view replacement or route exit. Preserve the compact
iPhone navbar offset and resolve it from the current safe area.

### Montserrat and scaling

Montserrat is Marao's primary font, with the existing Roboto/system fallbacks.
Use the shared theme typography variables and scalable layouts. Do not shrink
text automatically, use `transform: scale()`, or apply page zoom to make a
card fit.

The supported accessibility simulations are:

- normal text;
- stronger/bold text;
- 200% text size;
- 200% browser zoom;
- stronger/bold plus 200% text size.

Focused/publication coverage tests its selected configurations explicitly and
separately. Presentation-only development inspects the relevant layout instead
of replaying this matrix. OS Bold Text
does not have a reliable general web signal; the layout must tolerate its font
metrics rather than trying to detect it. VoiceOver, TalkBack, and OS
high-contrast modes are outside the current acceptance target.

The automated runner uses Chromium mobile device emulation, including the
phone user agent, touch behavior, device pixel ratio, OS text scale, safe-area
insets, and an explicit Marao light or dark mode. It also scales the shared
Marao typography tokens because Chromium does not resize every explicit CSS
length from its OS-scale setting alone. Repeated scrolling retains one emulation
session per page, and typography is reapplied after deferred cards mount. Font,
touch and layout assertions remain mandatory in selected automated checks. Treat it as a repeatable first-order
phone simulation and the automated release gate. Native iOS or Android Home
Assistant app inspection is recommended when a device is available, but it is
not required and must never be claimed unless it was actually performed. Its
200% page-zoom case uses half the effective layout viewport with increased pixel
density; this intentionally tests reflow without claiming to reproduce native
browser chrome.

Essential information and controls must remain visible and operable under the
supported simulations. Card height may grow. Touch targets must not shrink.

## Theme and visual language

- Use the shared Marao spacing, radius, typography, elevation, surface, state,
  and icon variables.
- Support the Marao light and dark theme modes independently.
- Normal text should meet 4.5:1 contrast; large text and meaningful control
  boundaries should meet 3:1.
- Pair color with text, icon, shape, or state. Color alone is not status.
- Active entity cards use the theme's domain/state highlight. Inactive,
  disabled, unknown, and unavailable states remain visibly distinct.
- Icon backgrounds that are intended to be circular must remain perfect
  circles.
- Use whitespace and alignment before adding decorative separators.

Simple, short animations are required when they explain an action or state:
popup entrance, direct slider movement, press progress, and immediate action
acknowledgment. Do not add continuous or ornamental animation.

Dashboard tap targets share `MaraoPressFeedback.js`: an immediate neutral surface
highlight and slight inward movement of noninteractive icon/content, followed by
a short smooth release. Quick taps remain perceptible without delaying actions
or haptics. Keep the outer surface, hit area, text layout and spatial anchors
fixed; never scale an interactive button or card. Animate only the intended
enabled target, cancel on scrolling or lifecycle/availability loss, and retain
specialized hold/slide owners. Reduced Motion keeps the stationary highlight and
removes content movement, including when the preference changes during a press.

The floating navbar glides its circle to the selected route or More in 320 ms.
A second selection redirects the circle from its drawn position, even when the
incoming page refreshes labels or icons. A change in the number of visible
destinations places it directly on the new slot. When Home Assistant mounts the
matching page, it enters over 340 ms from 24 CSS pixels in the direction of
travel. Back reverses the direction. Ambiguous route order uses a fade.
Menus reveal from their trigger. Opening a filter or entering and leaving a detail
moves its content once and preserves the opener and scroll position. Reduced Motion
shows the final route, panel and light tint immediately.

Light cards and fixed floor-plan markers blend reported colors for about 200ms
when foreground contrast permits. After an individual toggle, the initiating bulb
shows a ring that expands 5px and fades over 320ms if the service response and
the changed on/off report share a Home Assistant context ID. Duplicate controls
retain their reported state and tint. Reduced Motion suppresses the ring.
Dragging brightness, temperature or color updates the thumb immediately.
Availability problems appear immediately.

## Semantics and touch

- Use native `button`, `input`, links, and dialog semantics where practical.
- Every interactive control must be visibly at least 48 by 48 CSS pixels.
- Trigger ordinary actions on activation/release, not pointer-down.
- Do not rely on hover, an undocumented swipe, a long press with no visible
  progress, or a tooltip as the only explanation.
- Give every icon control an internal accessible name that describes its
  action and target. A visual tooltip is optional.
- Preserve meaningful DOM order and native keyboard behavior for ordinary
  semantic controls where it already exists. The strict access slider remains
  drag-only and must not gain a keyboard, tap, or button execution path.
- Do not add visible focus rings or other focus-only decoration.
- Localize every user-facing string, including concise actions such as
  `Unlock`. Layouts must tolerate their translations.

Popups must use modal semantics. While open, background content is inert, focus
stays within the popup, and closing restores focus to the invoking control.
The popup close control follows the same visible 48-by-48 rule.

Climate measured temperature includes a degree symbol in visible and accessible
text. Climate targets omit units and degree symbols.

## Entity and command states

Every interactive entity card must intentionally handle the states applicable
to it:

- initializing/loading;
- inactive and active;
- disabled;
- `unknown`;
- `unavailable`;
- disconnected;
- domain transitions such as opening, closing, locking, unlocking, or changing
  HVAC mode.

`unknown` and `unavailable` must be explicit, disabled, and visually neutral,
never substituted with a plausible safe-looking or active state. Disable
actions in either state.

Every recognized availability or fault/error reason uses the whole card surface and a visible localized cue. Complete availability shows its neutral status and affected source, taking priority over retained action/content errors; those errors remain stored until a successful retry or configuration replacement. Otherwise reported errors take priority over partial warnings and loading. Display the affected source above its reason. Tapping the name opens details. Administrators can request a reload for a uniquely identified integration entry from the card or choose a source in details. Partially available group and legacy summary tiles keep their normal counts and palette without unavailable counts or member-warning rows; room tiles show a concise neutral availability cue while keeping safe independent controls and navigation; member sheets retain individual statuses. Other partial cards show concise availability cues and preserve usable readings and safe actions. Apply shared problem colors after custom colors and artwork, with readable contrast in both themes. Hidden normal state text or icons cannot hide a problem reason. Keep service errors local to the initiating card until a successful explicit retry or configuration replacement, with one native notification and no automatic retry. Compact feedback replaces normal content without changing the card size; the details control opens the complete message. Card-owned media/history failures have explicit retry or back controls; empty content and ordinary loading remain distinct.

Use Home Assistant's native connection warning when its authenticated
connection is lost and disable entity actions until it recovers. Do not add a
competing global offline banner. After reconnecting, reconcile state before
allowing an action.

Show stale status only when the integration exposes an explicit, recognized
freshness signal. Do not infer staleness from arbitrary timestamps or timers.

For each completed interaction, emit immediate visual and haptic
acknowledgment and dispatch one explicit action. Keep rendering Home
Assistant's authoritative state and surface a readable error when the service
call reports one. Do not infer physical success from a successful service
response.

Climate controls have an explicit exception for requested mode and targets:
show the latest request immediately, shared across duplicate controls, with
localized pending feedback. Measurements, actual activity and availability
remain Home Assistant observations. Match mode and target independently; clear
the affected preview on rejection, target loss or 30 seconds without confirmation,
and report unconfirmed changes without retrying. Service acknowledgement alone
does not confirm a setting. Other card families retain authoritative display.

The current contract deliberately does not require a project-wide optimistic
pending, confirmation, or timeout state machine. Add one only when a specific
feature requires it and the user approves that scope.

## Haptic contract

Use Home Assistant's native strong/heavy haptic event for every button press
and at slider engagement. Use the existing browser vibration fallback only
where supported.

For strict access sliders:

- emit strong feedback at each newly crossed 10% progress boundary;
- emit each boundary's feedback at most once per gesture;
- emit a distinct strong completion haptic after a valid slide;
- do not emit completion feedback for a canceled or failed gesture.

Haptics supplement visible feedback; they never replace it.

## Action safety

### Access points: open and unlock

Opening or unlocking a lock, exterior door, gate, or garage door uses Marao's
strict slide control as the only execution path. Do not add a tap, hold,
double-tap, generic confirmation button, or non-drag alternative for the same
action.

The control must:

- show the authoritative current state nearby;
- use a concise localized visible label such as `Unlock`;
- expose an internal semantic name containing both action and target;
- have a track and thumb that meet the visible 48-by-48 minimum;
- show a rounded theme track without a progressing fill, with a label that fades during travel;
- accept starts across the entire measured round handle, including its edges, and reject the surrounding track;
- require deliberate travel to the completion boundary;
- establish horizontal intent before capturing the pointer;
- cancel when vertical motion indicates page scrolling before horizontal intent is established;
- do nothing on track/thumb tap, incomplete travel, early release, reversal
  below the boundary, pointer cancellation, route change, page hiding, or component removal;
- use the final horizontal position to complete when the thumb is in range,
  including releases above, below, or beyond the right edge of the track;
- dispatch once, only after valid completion on release;
- reset clearly on cancellation and remain driven by Home Assistant state.

The horizontal-intent behavior is required now; it is not a future
enhancement. Test it with touch-like pointer movement in the gallery.

### Access points: close and lock

Closing or locking uses a clearly labeled explicit tap and immediate feedback.
Do not use `toggle`, and dispatch no more than once for one activation.

### Other risky security actions

A risky security action that is not access-point open/unlock—such as disarming
an alarm or disabling a security/privacy control—requires a 1.2-second
press-and-hold.

- Draw continuous border progress around the control while held. Hide the
  progress stroke at rest and after release or cancellation.
- Dispatch only after the full duration.
- Release, cancellation, pointer loss, moving outside the control, route
  change, or disabling the entity before completion must reset without
  dispatch.
- Keep the current state and exact resulting action explicit.
- Give strong haptic feedback when the hold starts and again when it completes.
  Pair completion with immediate visual feedback and continue reflecting Home
  Assistant's state.

Destructive Marao administrative actions require explicit confirmation naming
what will be removed or replaced. Changes inside a native card dialog remain a
draft until Home Assistant Save; Cancel preserves the saved card. Native page,
section and card editing uses Home Assistant's own controls. Conversion and
resource-management operations retain their explicit recovery and confirmation
flows. The retired Save & Generate and History Restore UI is not a current contract.

## Shared component contracts

### Standard entity cards

- Card background and icon treatment follow the entity's domain and current
  state using theme variables.
- Active, inactive, transitional, unknown, unavailable, and loading treatments
  must remain readable in light and dark modes.
- The state and action cannot be ambiguous or encoded only by color.

Except Access summary cards, normal binary cards omit redundant on/off, stable lock and running/idle lines, retaining substantive labels, readings, counts, metadata and historical intervals. Use existing active/inactive backgrounds and configured or native icons without an additional round on/off badge, as requested by the user. Preserve localized accessible state even when icons are hidden. Explicit `show_state: true` does not restore redundant text, and `show_state: false` keeps its normal-state meaning. Access summary cards retain localized current lock state by default, matching cover access cards; explicit `show_state: false` hides that normal state text. Keep icon-only intent based on configured fields, and use the actual toggle for graph state cues.

### Room cards

- A room card with configured `light_entities` exposes one circular lights-off
  icon button at the lower left, visibly at least 48 × 48 CSS pixels. Its localized
  accessible name includes the room. It dispatches one `light.turn_off` action
  for the complete unique `light.*` list and has strong haptic feedback. There
  is no lights-on action.
- The child action must stop propagation so the card's separate room-navigation
  action still works. Disable the child control when Home Assistant is
  disconnected or any configured light is `unknown` or `unavailable`.
- Derive lighting from the complete explicit list, including active secondary
  lights. Neither an unrelated primary entity nor `lights_target_entity` changes
  membership. Recheck current target and connection availability on activation;
  room navigation remains independent of light availability.
- Normal room lighting uses the active/inactive background without an automatic
  status/count row or binary cue, as the user-approved room-only exception to
  non-color normal-state cues. Keep localized accessible lighting status,
  deliberate custom labels and visible neutral availability problems. Other
  families also omit the redundant round on/off badge while retaining their normal icons and meaningful state content.
- Room titles wrap across the full content width. The configured room icon is
  noninteractive decoration below the title. Place it low enough for the card's
  bottom edge to hide the icon's base, while keeping text, problems and controls
  readable. Crop it at the right edge as well.
- The Cases view keeps at least two safe room lights so the combined action and
  its disabled state can be checked without affecting hardware.

- Optional `climate_entity` adds a separate 48px off-only button beside lights, with an 8px gap. Reported mode colors remain during idle; actual activity controls the active icon. Native TURN_OFF takes precedence over supported off mode, with one dispatch and no fallback retry. Climate availability is independent of lights and navigation.
- Room color endpoints run from lighting at bottom left to climate at top right. One active source fills both endpoints; neither active is neutral. Retain endpoint properties and controls across reports, interpolate colors for roughly 300ms, and snap for problems or reduced motion.

### Glance readings

Glance uses one transparent owner with an optional title and one rounded surface per configured reading. Place the centered wrapping name above the 48px circular icon and primary value/unit. Use scalable secondary names (about 12px at normal scale), 10px/8px tile padding, 6px internal gaps and 8px tile gaps; share intrinsic rows to align icons and values across wrapped names. Hidden name/icon rows consume no space. Three equal tiles fit 282px usable width at normal/bold 18px primary text; local responsive sizing reduces columns for narrower hosts or enlarged text. Omitted readings and hidden icons leave no empty slots. Reading labels default to visible; `variables.show_reading_names: false` hides them visually without a label row while retaining semantic names and the independent group title. Keep per-reading statuses, Activity targets and aggregate diagnostics visible on the individual surfaces, including neutral disconnected content, without covering healthy readings with a group overlay.

### Card activity

Automatic Updated and activation timestamps move into the shared read-only Activity sheet. Retain primary date measurements. Icons open the themed sheet independently of card operating actions; strict slides and security holds remain unchanged. Keep the title, Date and Filters controls above internally scrolling content. Date and other list filters use the shared Marao dropdown, with synchronized current labels, selection and Reset; custom From/Through fields remain date inputs. Close child menus when hiding filters and dispose dropdown controllers on replacement or sheet close. Expand additional filters inline below this toolbar without shrinking or clipping controls. Use large date separators for each day, smaller time-only labels centered below their circular event symbols on the left rail, and inline details. Query only explicit sources, whitelist metadata, distinguish requests from reported results and incomplete coverage from empty results. Date/type filters apply before progressive display; origin/initiator require evidence. Glance tiles keep healthy readings visible during partial warnings.

### Value sliders

Ordinary covers and cover-backed ventilation interpolate only confirmed position geometry over bounded 200–500ms segments, retargeting from the drawn value without prediction. Targets and input values update immediately; passive frames dispatch nothing and emit no haptics. Retain the connected range, SVG and binding; snap/cancel on unavailable state, removal, hidden document or reduced motion. Sparse reports pause at the last endpoint. Light brightness, fan speed and color-picker sliders remain immediate.

Ordinary cover cards use a larger wrapping name and place their bold localized state inside the position bar, floating left while it fits before the target thumb and switching right when only that side fits. Measure the actual label including its padding, re-evaluate on text/font/width changes, and wrap in the roomier side if neither fits (prefer left on a tie). Keep the state authoritative while dragging, preserve custom labels and explicit state hiding, and omit the duplicate under the name. Let the bar grow for wrapping text. Covers without a supported position bar retain state below the name; other slider families retain their presentation.

- The track is tall enough to keep the thumb visibly centered and contained.
- Track and card backgrounds must differ. Track, fill, and thumb boundaries
  retain 3:1 contrast against adjacent surfaces, using persistent outlines when
  the palette uses pale backgrounds.
- Card, track, confirmed fill, and thumb use distinct backgrounds.
- Draw the track, confirmed fill and thumb together as vector shapes with
  consistent 1px strokes. Keep the semantic native range over the drawing;
  do not stack native thumb borders over separately clipped CSS curves.
- Reset the transparent native thumb's shadow and radius explicitly so iOS's
  default shadow cannot draw a square over the vector thumb.
- Inspect curve screenshots at device resolution (including 2× and 3× pixel
  density). A CSS-resolution screenshot discards the phone's extra pixels.
- Track and thumb are visibly 48px tall. The fill begins flush at the track's
  left edge and reaches its right edge at the maximum value, with no inset gap.
- Fill geometry follows the track in CSS so rotation and resizing cannot leave
  an old measured width behind.
- The progress fill is rounded to the same geometry as the thumb.
- Fill represents the current confirmed percentage or value.
- The thumb independently represents the user's target value.
- The fill never visually passes the thumb and never escapes the rounded track.
- Covers update the fill from live position while the target thumb may already
  be at the requested destination.
- Keep the native input mounted for a complete drag, including across Home
  Assistant state updates. Refresh its confirmed fill in place; cancellation
  or an unavailable/disconnected target must not dispatch the partial value.
- Keep idle value controls mounted across unrelated updates. Refresh when
  their own state, graph, language/theme metadata or service connection changes.

### Numeric input

All numeric entity inputs use the reusable up/down control rather than a range
slider. Use the entity's supported minimum, maximum, step, and current target.
The control occupies the useful height of its card and keeps arrows and value
large and readable.

### Climate

- Separate the operating mode, current temperature, and target control.
- Requested modes and targets show localized pending feedback for at most 30
  seconds. Matching reports confirm each setting independently; rejection or
  expiry restores the latest reported setting. Measurements, equipment activity
  and availability always remain authoritative; acknowledgement alone is not
  confirmation.
- Repeated steps use the latest requested target; mode changes use only targets
  supported by the reported capabilities. Preserve focus and allow further valid
  input while pending. No configuration setting or persisted request is needed.
- Show the measured temperature with a degree symbol, such as `20°`.
- A single supported mode turns on directly to that mode.
- Multiple supported modes open enabled Marao details. `enable_popup: false` suppresses built-in details while preserving authored actions, references and layouts; supported modes appear inline unless `show_mode_buttons: false`.
- Climate uses intrinsic compact sizing with a large measured temperature and optional `humidity_entity` percentage beside the shared vertical target selector, with 8px above and below it. The bold activity label sits at the bottom of the card. Invalid humidity is neutral and never disables usable climate controls. Authored grid sizes, ranges, graphs and enlarged typography may grow.
- Details place readings first, icon modes second, and activity and the identical selector at the bottom. Modes use 48px named buttons with 28px icons, a non-color selection cue and a localized selected/pending-mode heading. Wrap choices without shrinking. Missing measured/target values retain guarded placeholders.
- Mode and setpoint controls use a readable theme surface and state-colored
  selection treatment.
- Climate cards and their details show the mode color as a border on a neutral
  surface when Home Assistant reports idle. Active equipment uses a filled mode
  color. Off and availability problems retain their neutral presentation.

### Floating navbar

- The navbar is simple, floating, compact, and stays in one horizontal row.
- Configuration has no route-count cap. Fit full-size controls to the safe host
  width; reserve the rightmost slot for More when additional routes overflow.
- Center the matching vertical icon menu above More, bound it to the safe viewport
  and scroll it internally. Preserve configured order and active-route feedback.
- Active icon backgrounds remain circular.
- Pressing navbar controls or their icons must not add a rectangular browser highlight; retain the circular active fill and short press feedback.
- Keep button gaps compact without violating the visible 48-by-48 control rule.
- Derive iPhone positioning from the shared host-aware bottom inset and preserve
  twice the lowered safe-area offset, with a minimum 24px bottom gap. On other
  devices, including Android, use 24px plus the resolved bottom safe-area inset.
  Keep inset resolution live in CSS and honor an explicit host-provided zero when
  the host already protects the edge. Use the shared bottom-gap helper for navbar
  positioning, touch-barrier height, refresh feedback, page clearance and popup/
  maintenance padding; do not add the inset again in individual consumers.
- The navbar stays below open popups in the stacking order.
- An invisible full-width touch barrier extends from the navbar's top edge to
  the viewport bottom. It blocks underlying card taps and touch scrolling while
  retaining navbar controls and higher popup interactions; previews omit it.
- The fullscreen shell hides Home Assistant's native top bar only while a
  Marao dashboard is active and restores the normal Home Assistant chrome when
  the user leaves it.

### Popups

- Animate upward from the bottom.
- Every popup sheet keeps internal bottom padding equal to the navbar’s bottom-to-screen gap, including history, detail and light-color sheets; do not reserve navbar height inside a sheet that covers navigation.
- Stay above the navbar and all dashboard cards.
- Keep a visible close button and internal scrolling.
- Use content-driven height by default, growing to the available viewport with
  at least 50px top clearance (or the top safe inset when larger). Explicit
  fixed/max heights remain supported.
- Keep the backdrop full-screen and constrain the sheet's usable area to the
  overlay's own top/side safe bounds. Short sheets retain their bottom placement;
  tall sheets clamp to available height, including while open during rotation.
- Keep the title and close control outside the content scroller, so the scrollbar
  starts below the header. Round all four sheet corners to 36px, use an 8px outer
  bottom gap and at least 8px at the sides, increased by side safe areas when needed.
  Apply bottom safe-area clearance inside the content scroller rather than lifting
  the sheet above the screen edge.
- On wider layouts, stay centered and use the first dashboard column's width
  rather than stretching across the screen.
- Keep the background inert, trap focus, close through explicit close/back
  behavior, and restore focus.
- Recognize Marao's native sheet in scroll containment. Preserve native value
  slider touch defaults inside it; cancelling `touchmove` prevents iOS dragging.
  Leave all native-sheet touch movement to the browser, including initial
  zero-vertical movement and edge reversals. Use the sheet's CSS overscroll
  containment and keep the backdrop guarded independently.
- Keep each card's native `ha-card` surface connected during state updates.
  Connect replacement content before removing the previous content. Detaching
  the surface or emptying it during an update can reset WebKit's page/sheet scroll.

### Cameras, graphs, and media

Plex supports full shelves or a compact poster opener through optional `apple_tv.plex.display: inline|popup`; omission preserves full shelves. Compact presentation keeps only TV name, library title, content reference and poster artwork, without counters. Its popup reuses the complete library. Errors and Retry belong to each affected shelf, including three separate shelf errors when the library root fails; healthy shelves and the library surface retain normal styling. Plex home uses exactly three shared shelves: Continue Watching, Movies and TV Series. Group first-level library children by returned media classes; preserve order/identity and readable partial errors. Use 176px title tiles with approximately 160×240 covers, native horizontal rails, 48px named arrows, reduced-motion-aware scrolling and trailing bounded Load more batches. Browsing/arrows never dispatch services; preserve independent offsets across unrelated updates and Back, with owner-cleaned listeners/observers. Series open in the existing sheet with the selected TV mapping. Plex library is an independently selectable `custom:marao-plex-library-card` with its own Apple TV and Plex setup. Existing Apple TV media cards retain their owned Plex Watch section and saved settings unchanged. Reuse the parent TV and its selected Plex/Rivulet playback mapping; browsing and target selection are read-only. Plex playback keeps its explicit client mapping. Rivulet uses a validated movie/episode `rivulet://play/<ratingKey>` link sent to the Apple TV, without Plex source/scan/client-play actions. Its optional browse entity or automatic same-server registered Plex entity supplies metadata only; missing session discovery is explained without fictional fallback. Rivulet must use HA's same Plex server/profile; links do not switch that context. One profile uses HA's connected Plex account. Keep returned item/resume IDs exact, and bound wake/open/discovery readiness to 30 seconds with cancellation on owner/TV/account/connection loss. Never send playback to an unavailable Plex client or claim service acknowledgement means Playing. Keep private library responses in owner-scoped memory; render posters only through HA's authenticated Plex image proxy, never a raw token-bearing Plex URL. Failed reads do not trigger automatic retries. Test device actions with the fictional media fixtures and preserve real Plex server configuration and history.

App shortcuts provide a default source-launch action and one strong haptic per enabled tap. When their target player is off, await its Turn on request before selecting the app; stop after failure, owner/context loss or unavailability. Already-on players select the app directly.

Built-in media playback, volume, app and Apple TV remote buttons are tap controls. Do not generate hold actions, progress rings or long remote commands for directions or Select. Preserve authored custom hold actions through the existing shared action owner.

- Camera cards use Home Assistant feeds and Marao-owned Frigate/UniFi Protect
  event presentation. Activating a camera card opens live popup video above events.
  Dashboard tiles can prefer an explicitly configured low-resolution source and
  use Frigate's authenticated go2rtc proxy directly. Popup video uses its independently
  selected entity. Tapping popup video opens that same video full screen. Do not
  autoplay audio. Show unavailable feeds and provider failures explicitly.
  Healthy camera cards show only full-width video and an optional slim title
  above it. Hidden titles leave no row. Loading, snapshot, buffering and recovery
  feedback stays within the media area; no permanent icon/state/quality footer.
- Graph cards use Marao's shared, project-owned 24-hour background trace. It
  requests Home Assistant recorder history once for the displayed graph entity,
  appends the authoritative live numeric state, and does not nest a native
  history-graph card or load another card resource.
- Keep the current reading and any entity control usable when history is empty
  or cannot be loaded; leave the background trace neutral in that case. The
  optional line, fill, color, and transparent graph-background tint must not
  make card text or controls less readable.
- A toggle-graph card derives its control state and availability from
  `toggle_entity`, never from the numeric metric it displays.
- Media popup action buttons show their icons rather than leaking service or
  action text into the visual control; each still has an internal semantic
  name.
- Lazy-load camera, graph, and secondary popup content when possible; a graph
  history request is on demand and deduplicated for its rendered card.

## Performance and reliability

- Subscribe to Home Assistant state updates instead of aggressive polling.
- Update the affected component rather than rerendering the entire dashboard.
- Reserve usable space for asynchronous content to avoid disruptive layout
  shifts.
- Keep primary state and controls usable while secondary content loads.
- Clean up subscriptions, timers, pointer capture, and event listeners when a
  component disconnects.
- Treat multiple service dispatches from one interaction as a correctness
  defect.

## Release verification

Affected release checks select relevant profiles from the following supported layouts; the complete gallery matrix requires an explicit comprehensive request:

| Profile | Viewport |
|---|---:|
| Reflow minimum | 320 × 700 |
| Representative iPhone portrait | 390 × 844 |
| Representative iPhone landscape | 844 × 390 |
| Representative Android portrait | 360 × 800 |
| Representative Android landscape | 800 × 360 |

Also inspect a larger phone where a changed layout needs it. The release check
in explicitly requested comprehensive verification cover light and dark behavior
and the supported typography matrix below. Focused releases select relevant
profiles for changed components:
normal, bold, 200% text, 200% zoom, and bold plus 200% text. Test 200% text and
200% browser zoom as distinct configurations.

For affected interactions, verify:

- a cold route load and complete vertical scroll;
- no horizontal page scroll at 320 CSS pixels;
- safe-area placement and navbar clearance;
- popup size, scroll, inert background, focus containment, and close/restore;
- loading, active, inactive, unknown, unavailable, disconnected, and reported
  error behavior where applicable;
- one safe external entity change appears without reloading;
- buttons, numeric controls, normal sliders, strict access sliders, and
  press-and-hold controls dispatch no duplicate actions;
- no warning/error cards, relevant console exceptions, failed resources, or
  repeated failed requests.

Strict-slide release coverage includes tap, partial drag, near-complete cancel,
reverse drag, vertical-intent cancel, completed and incomplete releases above or
below the track, right-edge overtravel, pointer cancellation,
route change, valid completion, unavailable, and disconnect cases. Verify the
10% haptic boundary logic with the focused component test; browser automation
cannot prove physical vibration strength.

The release contract does not require VoiceOver, TalkBack, OS high-contrast
modes, a desktop browser target, a physical phone, or real physical-device
actuation. Do not claim those were tested.

## Definition of done

A change is done when:

- it matches the requested behavior and this contract;
- reusable behavior is fixed in its shared implementation;
- builder, generator, runtime, theme, translations, documentation, tests, and
  gallery remain aligned where applicable;
- minimal verification matches the requested outcome; deeper selected checks cover
  concrete risks rather than hypothetical cases;
- any agent UI inspection uses disposable Home Assistant; observed relevant warnings
  are fixed at the root;
- no essential content clips under the relevant mobile/text configuration;
- state and safety gestures are correct for affected actions, with one dispatch
  per completed interaction;
- visual checks may be handed to the user with a short watch list; nontrivial logic
  has the smallest useful check, without an automatic browser or profile matrix;
- publication uses its independent affected gate, with comprehensive coverage only when explicitly requested;
- no known relevant violation of this contract remains at publish time, even
  when the automated gate cannot detect it;
- routine results are reported concisely and any known limitation is stated.

Battery-group defaults use the minimum valid member percentage for the shared battery palette: below 20 red, 20–below 80 yellow, 80–100 green. The first usable reading and existing counts keep their meaning. A critical group with partial availability retains its red surface and low count without an unavailable-member warning. Noncritical partial groups retain their normal palette; complete neutral loss and reported errors retain their priority.

Strict-access cards in Home Assistant grids use the available grid row when the configured columns would leave less than 144px per cell. This keeps the fixed thumb and wrapping label contained at 200% zoom, including generated, popup and native card hosts, without changing saved column preferences.

### Uniform control grids

Light, fan, cover, access-summary and opening/closing/locking controls use compact
content-driven surfaces. Title and useful readings form a text block beside the
icon; supported sliders follow directly. Absent fields reserve no empty region.
An embedding narrower than the 172px reference cell, or enlarged text in a
constrained embedding, may wrap the header vertically when adjacency cannot
contain readable text and the full-size icon. Keep both
blocks contained and separate; Marao-owned sections instead reflow their columns.
Ordinary short 50% value-slider examples fit within 140px in 172px-wide cells at
normal typography. This reference is never a clipping limit. Strict access keeps
its 64px track and 54px thumb; configured labels reflow with width and text size.
State changes and errors replace content inside the same footprint. Redundant
normal On/Off text stays invisible in a reserved state slot.

Each owned logical section uses `custom:marao-control-grid`: all content rows
share their tallest intrinsic height, with an 8px gap. Automatic domain groups
retain their order, widths and group starts inside that same height boundary.
Explicit sections size independently. Two-column sections fit normal/bold
320px, 360px and 384px phone viewports, including host margins, and
282px/322px/346px embedded sections. A shared 120px floor and
six-times-primary-font policy governs capacity, requiring 248px of usable width
for two columns at 18px or 20px primary text, and 272px at 22px. Narrow cards
wrap content and grow vertically; control targets and room icons keep their sizes.
Substantially enlarged text still reduces the column count. Logo-only media-app groups
use an 80px cell minimum because their labels remain accessible rather than
visible; three app shortcuts therefore fit on phone widths. App surfaces stay
80px square with 18px corners, centered in their cells rather than expanding to
fill them; compact availability/error feedback fits inside the tile. Mixed
groups retain the ordinary floor. This does not cap content
height. Preferred columns reflow together before
controls become cramped; incomplete rows keep their normal width. All Marao
content families except app shortcuts fill their cells, including native primary hosts and detailed
history/event surfaces. Headings use intrinsic structural rows; navbar and popup
definitions remain outside content sizing. Raw configurations keep their factory
and internals; raw siblings do not disable owned surface equality. Independently
authored Home Assistant containers keep their native ownership.

In focused/publication coverage, reviewed theme-independent geometry/behavior runs in light; representative
appearance, state cues and contrast remain covered in both themes. Theme-sensitive
contracts keep their additional combinations. Share compatible visits, preserve
distinct native gestures and text-versus-zoom cases, and validate explicit reuse
against current dependencies, environment and cleanup. Final inspection is current.

Numeric history details use a separate visible 48px History control and the shared
single-layer sheet. Selection/timestamps and full-resolution summaries remain
readable outside the canvas; 1h/6h/24h filters reuse history. Known unavailable
intervals break lines, isolated readings remain points, and rendering reduction
preserves peaks. Only measurement series show the labeled sample average.
Calendar energy ranges follow the HA timezone, including daylight-saving days.
Parent sheets retain mounted content, scroll and focus through history drill-in;
Close, browser navigation and removal release chart resources and inert state.

Tap a detail plot or drag predominantly horizontally by 10 CSS pixels to inspect
the nearest recorded reading or the selected energy interval. The guide and
readout follow the finger. A tap, completed scrub or selection arrow confirms
one reading. Numeric and stepped power plots show a ring on the measured point.
Energy plots outline the selected bar at its drawn width and height. Measured
zero uses a baseline segment. A missing interval uses a time-axis tick and the
missing-data readout. The emphasis fades over 280 ms and leaves the static
selection visible. Reduced Motion shows that selection immediately. Cancelled
drags restore the prior reading. Vertical scroll and pinch zoom remain native,
including on the state timeline. Inline sparklines keep their History action.

Number controls place a large scalable value and its unit on the left, with the shared Climate up/down stepper on the right. Reuse the same stepper renderer, button geometry and native number adjustment handler; retain entity min/max/step, authoritative readings and disabled unavailable controls.

Dishwasher keeps its reported operation and name visible without cycle indicators in ready/inactive and other non-cycle states. Running, paused and delayed-start states show configured cycle indicators; unavailable optional readings stay neutral locally and never mark the whole appliance as faulty. Do not display a selected or stale program as active while idle. Native sizing defaults to automatic height so the same card grows and shrinks with cycle content, preserving explicit authored grid sizes. Main-entity availability, disconnection, reported faults/actionrequired and configured consumable warnings retain their normal semantics. Dishwasher readings use integrated icon-and-value indicators. The optional Show reading labels setting hides captions visually while retaining semantic names and all values; omission preserves visible labels. Remaining time uses an hourglass countdown icon. Show valid reported progress as a circular ring with the percentage inside; missing or invalid progress is neutral. Remaining time retains its reported unit, and the program icon follows the reported active program, with a native or dishwasher fallback for unrecognized programs. Keep configured consumable warnings visible and preserve optional sensor selections.

### State-stable content

The same rule applies inside popups. Media metadata, numeric controls, forecast
items, timelines, chart plots/statistics and configured device rows keep their
normal slots while data loads or fails. Do not retain stale measurements to fill
those slots. Only presentation metadata such as names and capability descriptors
may survive missing attributes; service dispatch still checks the live entity.
Weather uses a static condition-based sky, large temperature and available current metrics. Native Weather cards default to automatic height so wrapped titles, readings and enlarged text reserve their full space in Home Assistant sections, while explicit authored grid sizes remain preserved. Hourly and daily forecasts open in the shared popup. Alarm actions retain the
code-entry slot in all layouts. Only Dropdown and Grid are offered; omission renders Dropdown without changing
saved configuration. Dropdown commits actions without a hold,
while Grid uses two arming columns, held bypass and a full-width strict Disarm
slide. Every mode has a distinct icon; the authoritative selected option has a
state color plus a check/pressed cue. Unknown, unavailable and disconnected states
remain neutral. These are alarm-specific exceptions to the general security-hold rule. Camera events use a bounded,
internally scrolling viewer with fixed-aspect media, so initial loading, filters,
empty results and playback errors do not move the rest of the popup. Lazy loading
still adds events to that viewer. Native compilation uses the corresponding card
shell and retains its footprint on failure. Raw Home Assistant cards keep their
own implementation. Configuration changes and width/text-size changes may reflow.

Optional Climate manual heating uses the bound real temperature sensor and version-1 logical-switch feedback. Missing/stale readings never display retained climate temperature. Card and owned details show confirmed/partial output status and deliberate on/off requests; only positive controller permission and complete output availability permit start. Off stays accessible during partial output loss and backend handoff while connected. Browser lifecycle never starts heat or performs recovery; the HA controller owns exclusive arbitration, persistent request/mode memory, browser-independent restoration and startup without replay. Existing cards retain their current behavior without the optional bindings.
