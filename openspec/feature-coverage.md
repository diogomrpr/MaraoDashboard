# Baseline feature coverage

Current authoring is defined by [use-home-assistant-dashboard-editor](changes/use-home-assistant-dashboard-editor/proposal.md).
The builder/backend rows below retain historical coverage and do not restore
retired runtime dependencies. Ordinary native authoring uses
[`native-cards.js`](../frontend_src/native-cards.js),
[`native-card-editor.js`](../frontend_src/native-card-editor.js),
[`native-bootstrap.js`](../frontend_src/native-bootstrap.js) and
[`ordinary-model.js`](../frontend_src/ordinary-model.js). Focused catalog/editor,
shared-settings and conversion/session tests live alongside the existing runtime
checks in `tests/frontend/`; the selector map tracks those current owners.

The initial inventory was reviewed against v0.5.1 on 2026-10-09. Updated on
2026-10-11 for the 0.6.0 implementation candidate: ordered editable pages,
explicit room membership, Entity Groups, energy formatting and shared problem
presentation. Linked checks identify coverage; they do not establish a release
or preserved-install pass. This documentation change affects no cards.

The alarm sheet and explicit service-opener work is tracked in [add-alarm-controls-and-service-access-openers](changes/add-alarm-controls-and-service-access-openers/proposal.md). Its focused security checks also cover original appliance warning/command compatibility.

## Shared card catalog

These shared entity cards are entries in [the editor catalog](../custom_components/marao_dashboard/editor.py).
The additional page roles and security controls are covered below.
Each also inherits [mobile layout](specs/mobile-theme-layout/spec.md) and
[state/action rules](specs/entity-state-actions/spec.md). Public options below
are configuration keys, not a second schema; read the catalog, card documentation
and affected runtime before changing their shape.

| Card | Existing behavior/options | Contract |
| --- | --- | --- |
| `md_camera_card` | Native live preview, optional `popup_stream_entity`, generated popup video above events, fullscreen; `popup_hash`, `event_provider`, Frigate camera/instance, Protect media source, native Netatmo recordings, `event_limit` | [Camera/history](specs/camera-history-content/spec.md); [explicit streams](changes/adapt-camera-quality-to-bandwidth/specs/camera-history-content/spec.md) |
| `md_light_card` | Toggle, supported brightness, `enable_slider`, `card_color`, `custom_label` | [Values](specs/value-numeric-controls/spec.md), [cards](specs/card-behaviors/spec.md) |
| `md_cover_card` | State and position with confirmed fill/target thumb, `card_color`; separate access classification | [Values](specs/value-numeric-controls/spec.md), [cards](specs/card-behaviors/spec.md) |
| `md_climate_card` | Mode/current/target, single mode or generated mode sheet, single/range target stepping; graph entity/color, `show_graph`, `show_mode_buttons`, `setpoint_label`, `mode_selector_hash` | [Cards](specs/card-behaviors/spec.md), [values](specs/value-numeric-controls/spec.md), [history](specs/camera-history-content/spec.md) |
| `md_fan_card` | Toggle and supported percentage, `enable_slider`, `card_color`, `custom_label` | [Values](specs/value-numeric-controls/spec.md), [cards](specs/card-behaviors/spec.md) |
| `md_media_card` | State/title/artist, generic/Apple TV popup; artwork, background color, `popup_hash` | [Cards](specs/card-behaviors/spec.md) |
| Standalone Plex library and owned Plex Watch section | Parent Apple TV selection, one HA Plex profile, Continue Watching/resume, independent same-server browsing, Plex client or Rivulet Apple TV link playback and bounded launch; private HA-proxied posters | [Plex change](changes/add-plex-watch-card/proposal.md); [model checks](../tests/frontend/marao-plex.test.js); existing native editor and visibility component checks; `--component plex` |
| `md_access_card` | Locks and door/garage/gate covers, `popup_hash`; strict opening/unlocking and explicit safe closing/locking | [Actions](specs/entity-state-actions/spec.md), [cards](specs/card-behaviors/spec.md) |
| `md_sensor_card` | Numeric/binary states, filtered Activity icon, `md_card_color`, `on_icon`, `off_icon` | [Cards](specs/card-behaviors/spec.md) |
| `md_switch_card` | Toggle, `power_entity`, `power_unit`, power graph, active/graph colors and line/fill visibility | [Cards](specs/card-behaviors/spec.md), [history](specs/camera-history-content/spec.md) |
| `md_number_card` | Native number/input-number min/max/step up/down input | [Values](specs/value-numeric-controls/spec.md) |
| `md_wallbox_current_card` | Shared current input, up to three `shortcuts` | [Values](specs/value-numeric-controls/spec.md), [cards](specs/card-behaviors/spec.md) |
| `md_vacuum_card` | Native start/pause/return capabilities; icon and `action_1`–`action_3` with explicit segment, optional name/icon/service/native data; documented segment command default | [Cards](specs/card-behaviors/spec.md), [command compatibility](../tests/frontend/marao-security.test.js) |
| `md_battery_card` | Battery thresholds, `on_icon`, `md_card_color`, neutral unavailable state | [Cards](specs/card-behaviors/spec.md) |
| `md_dishwasher_card` | Operation, progress, remaining time, program, salt and rinse-aid entities | [Cards](specs/card-behaviors/spec.md) |
| `md_washing_machine_card` | Running/idle state and domain treatment | [Cards](specs/card-behaviors/spec.md) |
| `md_graph_card` | Live metric and 24-hour trace; line/fill/icon visibility, graph color/background | [History](specs/camera-history-content/spec.md) |
| `md_toggle_graph_card` | Metric trace plus independently guarded `toggle_entity`; active/inactive background, content and icon options | [History](specs/camera-history-content/spec.md), [cards](specs/card-behaviors/spec.md) |
| `md_timeline_card` | Project-owned timeline, optional `timeline_name` | [History](specs/camera-history-content/spec.md) |
| `md_entity_group_card` | Light, cover, climate and battery summaries with explicit membership, independent popup identity and supported member filters/options | [Cards](specs/card-behaviors/spec.md), [groups](../docs/src/content/docs/cards/entity-group.mdx) |
| `md_navigation_card` | Entity-free page shortcut, label prefix and icon/card colors | [Generation](specs/dashboard-generation/spec.md), [cards](specs/card-behaviors/spec.md) |

Most cards render through [MaraoCards.js](../custom_components/marao_dashboard/frontend/MaraoCards.js).
Generation lives in [generator.py](../custom_components/marao_dashboard/generator.py),
and options are explained in [card documentation](../docs/src/content/docs/cards/index.mdx).
The broad existing action/card regression file is
[marao-climate-card.test.js](../tests/frontend/marao-climate-card.test.js), despite
its name; camera/history/visibility and focused browser checks cover their own paths.

## Additional templates and runtime components

These roles complement the shared entity catalog. The unified page editor exposes
page roles through ordinary section/card descriptors; raw cards remain preserved.

| Public name/component | Existing role | Contract and source/check |
| --- | --- | --- |
| `md_base_card`, `md_title_card` | Generic presentation and noninteractive section headings | [Cards](specs/card-behaviors/spec.md); [visibility checks](../tests/frontend/marao-card-visibility.test.js) |
| `md_header_card`, `md_weather_card`, `md_glance_card` | Date/person/air-quality header; condition/temperature/available forecasts; one–three independent responsive reading tiles with optional visible labels | [Cards](specs/card-behaviors/spec.md); [card checks](../tests/frontend/marao-climate-card.test.js) |
| `md_room_card` | Room navigation, explicit readings and lighting membership; guarded multi-light All off action; approved room-only background state | [Cards](specs/card-behaviors/spec.md); [card checks](../tests/frontend/marao-climate-card.test.js) |
| `md_scene_card` | Native input-select/select options and authoritative selected state; separate from overview `scene.turn_on` buttons | [Cards](specs/card-behaviors/spec.md); [card checks](../tests/frontend/marao-climate-card.test.js) |
| `md_security_card`, internal `md_alarm_controls_card` | Authoritative alarm state, generated capability-aware sheet, transient masked numeric/text code, tap arming and held disarm/bypass | [Alarm change](changes/add-alarm-controls-and-service-access-openers/specs/card-behaviors/spec.md); [security checks](../tests/frontend/marao-security.test.js), [native safe checks](../tests/test-ha-security.js) |
| `md_media_app_card` | Apple TV source shortcut | [Cards](specs/card-behaviors/spec.md); [generator checks](../tests/components/marao_dashboard/test_generator.py) |
| `md_access_action_card`, `md_access_hold_action_card`, `md_access_slide_action_card` | Explicit service actions, 1.2-second security hold, strict access slide for lock/cover and explicitly selected button/switch/script openers | [Actions](specs/entity-state-actions/spec.md), [opener change](changes/add-alarm-controls-and-service-access-openers/specs/entity-state-actions/spec.md); [security checks](../tests/frontend/marao-security.test.js), [card checks](../tests/frontend/marao-climate-card.test.js) |
| `custom:marao-card`, `custom:marao-navbar-card`, `custom:marao-popup-card` | Shared renderer, floating routes, modal sheet | [Navigation/popups](specs/navigation-popups/spec.md); [MaraoCards.js](../custom_components/marao_dashboard/frontend/MaraoCards.js), [navbar checks](../tests/frontend/marao-navbar-card.test.js) |
| Native card surface lifecycle | Connected surfaces preserve page/sheet scroll during HA updates, including WebKit | [Scroll regression](../tests/test-ha-scroll.js), [surface checks](../tests/frontend/marao-card-visibility.test.js); `--component scroll` |
| `marao-slide-to-open` | Embedded strict-slide element and gesture lifecycle | [Actions](specs/entity-state-actions/spec.md); [MaraoDashboard.js](../custom_components/marao_dashboard/frontend/MaraoDashboard.js) |
| `custom:marao-state-timeline-card`, `custom:marao-energy-period-card` | 24-hour state transitions and day/month period sheets | [History](specs/camera-history-content/spec.md); [history checks](../tests/frontend/marao-history-cards.test.js) |
| `custom:marao-camera-events-card`, `custom:marao-frigate-events-card` | Current event card and compatibility registration; provider selection, list/refresh/back/detail | [Camera/history](specs/camera-history-content/spec.md); [event source](../custom_components/marao_dashboard/frontend/MaraoFrigateEventsCard.js), [event checks](../tests/frontend/marao-frigate-events-card.test.js) |

## Configuration and product operations

Stock Monaco search/replace, contextual completion, native diagnostics/folding
and session continuity use [`json-editor.test.js`](../tests/frontend/json-editor.test.js)
and the focused [`json-editor-checks.js`](../tests/json-editor-checks.js) scenarios.
The safe [JSON draft](../ha-test/json-editor-example.json) uses existing Studio and
Cases entities; runtime card behavior is unchanged.

| Existing surface | Baseline contract | Source/check |
| --- | --- | --- |
| Single-entry integration/config flow, admin editor/WS, generation service/dry run, fingerprinted assets and unload | [Integration lifecycle](specs/integration-lifecycle/spec.md) | [Setup](../custom_components/marao_dashboard/__init__.py), [flow](../custom_components/marao_dashboard/config_flow.py), [setup checks](../tests/components/marao_dashboard/test_init.py) |
| Enabled/visible supported registry discovery, entity/device areas, Home fallback, empty/legacy starter repair | [Integration lifecycle](specs/integration-lifecycle/spec.md) | [Generator](../custom_components/marao_dashboard/generator.py), [generator checks](../tests/components/marao_dashboard/test_generator.py), [setup checks](../tests/components/marao_dashboard/test_init.py) |
| Shared Visual/JSON draft, format/schema/entity help, save/discard/open/history, confirmations | [Builder](specs/visual-builder/spec.md) | [Panel](../frontend_src/MaraoDashboardPanel.js), [model](../frontend_src/editor-model.js), [model checks](../tests/frontend/editor-model.test.js) |
| General name/slug/theme/icon; ordered pages/sections/cards; landing selection; independent navbar pin/order; named page deletion and immediate individual-card deletion | [Builder](specs/visual-builder/spec.md) | [Panel](../frontend_src/MaraoDashboardPanel.js), [model checks](../tests/frontend/editor-model.test.js) |
| Explicit room membership and opt-in area suggestions; versioned legacy snapshots; entity metadata/raw cards; per-section automatic or 1–6 columns; mixed shortcuts | [Builder](specs/visual-builder/spec.md), [generation](specs/dashboard-generation/spec.md) | [Model](../frontend_src/editor-model.js), [generator checks](../tests/components/marao_dashboard/test_generator.py) |
| Editable Home, Rooms/room detail and custom pages; ordinary group/room/navigation/heading cards, independent generated popups and unpinned shortcuts | [Generation](specs/dashboard-generation/spec.md), [cards](specs/card-behaviors/spec.md) | [Generator](../custom_components/marao_dashboard/generator.py), [visibility checks](../tests/frontend/marao-card-visibility.test.js) |
| Security starter cards: alarm, explicit access lists and action entities | [Generation](specs/dashboard-generation/spec.md), [actions](specs/entity-state-actions/spec.md) | [Catalog](../custom_components/marao_dashboard/editor.py), [generator checks](../tests/components/marao_dashboard/test_generator.py) |
| Energy starter cards: house power, month/today energy/cost, configurable unit/precision, loads/toggles, appliances and independent period popups | [Generation](specs/dashboard-generation/spec.md), [history](specs/camera-history-content/spec.md) | [Generator](../custom_components/marao_dashboard/generator.py), [history checks](../tests/frontend/marao-history-cards.test.js) |
| Wallbox starter cards: status, charging power/max current, current input/presets and pause/resume | [Generation](specs/dashboard-generation/spec.md), [values](specs/value-numeric-controls/spec.md) | [Catalog](../custom_components/marao_dashboard/editor.py), [generator checks](../tests/components/marao_dashboard/test_generator.py) |
| Media starter cards: explicit players, editable generic/Apple TV controls/apps, bounded seek and short/long commands | [Builder](specs/visual-builder/spec.md), [cards](specs/card-behaviors/spec.md) | [Panel](../frontend_src/MaraoDashboardPanel.js), [generator checks](../tests/components/marao_dashboard/test_generator.py), [card checks](../tests/frontend/marao-climate-card.test.js) |
| JSON/YAML preservation, custom markers, per-file atomic writes, owned manifest cleanup, save recovery, 20-version history/restore | [Generation](specs/dashboard-generation/spec.md), [integration](specs/integration-lifecycle/spec.md) | [History](../custom_components/marao_dashboard/history.py), [history checks](../tests/components/marao_dashboard/test_history.py), [generator checks](../tests/components/marao_dashboard/test_generator.py) |
| Owned dashboard/theme patches, exact legacy migration, manual Repair, unrelated configuration preservation | [Integration lifecycle](specs/integration-lifecycle/spec.md) | [Patches](../custom_components/marao_dashboard/config_patch.py), [migration](../custom_components/marao_dashboard/legacy_migration.py), [patch checks](../tests/components/marao_dashboard/test_config_patch.py), [update guide](../docs/src/content/docs/help/update.md) |

The realistic unpinned **Studio** fixture combines a title section, a two-column
energy/light section with duplicate light occurrences, an empty drop section, independently configured Media and Energy popups and a raw
card. Home links to it through an entity-free shortcut. The release mobile runner’s
`--pages` option checks every generated view in addition to Cases and popups;
[fixture tests](../tests/frontend/gallery-cases.test.js) retain its composition.

## Cross-cutting decisions and verification

| Decision/contract | Baseline and evidence path |
| --- | --- |
| Blue/navy light/dark palette, Montserrat scaling, full-width summary titles; shared icon/title headers for light/fan/cover/strict openers (including slider-absent variants); touch sizes, contrast and localized states | [Mobile theme/layout](specs/mobile-theme-layout/spec.md), [slider header change](changes/align-slider-card-headers/proposal.md), [prior decisions](project-context.md); [theme](../custom_components/marao_dashboard/frontend/themes/MaraoDashboard/marao-dashboard.yaml), [text checks](../tests/frontend/marao-text-scale.test.js), [focused geometry](../tests/test-ha-card-alignment.js) |
| Distinct vector slider surfaces, native input lifetime, iOS shadow reset, independent confirmed/target values, numeric/climate stepping | [Values](specs/value-numeric-controls/spec.md); [slider runner](../tests/test-ha-value-sliders.js) |
| Scoped native header hiding, single-row safe-area navbar with vertical overflow, modal focus/inert/restore and internal scroll/zoom clearance | [Navigation/popups](specs/navigation-popups/spec.md); [dashboard runner](../tests/test-ha-dashboard-e2e.js), [alignment runner](../tests/test-ha-card-alignment.js) |
| Authoritative state, actual-target guards, immediate single dispatch/errors, native offline warning, strong haptics, horizontal-intent slides/cancellation and security holds | [Actions](specs/entity-state-actions/spec.md); [card checks](../tests/frontend/marao-climate-card.test.js), [dashboard runner](../tests/test-ha-dashboard-e2e.js) |
| Loading/empty/error/unavailable history/media, deduplicated on-demand requests, stale-result and removal cleanup | [Camera/history](specs/camera-history-content/spec.md); [history checks](../tests/frontend/marao-history-cards.test.js), [event checks](../tests/frontend/marao-frigate-events-card.test.js) |
| Per-card energy conversion/precision, mixed source units and past nonnumeric states without false conversion errors; numeric metadata failures remain explicit | [Cards](specs/card-behaviors/spec.md), [history](specs/camera-history-content/spec.md); [format checks](../tests/frontend/marao-energy-format.test.js), [safe history fixtures](../ha-test/custom_components/history/__init__.py), [energy browser checks](../tests/test-ha-energy-format.js) |
| One disposable dashboard, exhaustive Cases and realistic counterparts, safe entities/providers, private credentials/artifacts, current-workspace preparation | [Gallery/release](specs/gallery-release-verification/spec.md); [preparation](../ha-test/prepare.js), [dashboard JSON](../ha-test/marao_dashboard_test_dashboard.json), [Cases YAML](../ha-test/dashboard/views/00-card-test.yaml), [coverage](../ha-test/cases.json), [gallery checks](../tests/frontend/gallery-cases.test.js) |
| Mobile/text/theme matrix, final affected-card visual gate, meaningful focused tests, HACS boundary, exact-commit CI and honest limits | [Workflow](specs/repository-workflow/spec.md), [gallery/release](specs/gallery-release-verification/spec.md); [commands](../package.json), [mobile runner](../tests/test-ha-dashboard-accessibility.js), [package checks](../tests/frontend/package-boundary.test.js) |
| Retired native HA reconnect verification | [Dated context](project-context.md#retired-native-home-assistant-reconnect-verification); outage injection, stable-fix expiry probe and follow-up retired by user request on 2026-10-29; disconnected-action unit checks remain |

## Upgrade coverage responsibility

Saved JSON, defaults, generated contracts and APIs require preservation decisions,
historical provenance, independent expected JSON and feature-to-assertion coverage.
The candidate includes [the executable inventory](../ha-test/upgrade/coverage.json),
[historical fixtures](../ha-test/upgrade/fixtures/inventory.json),
[the preserved-install runner](../tests/test-ha-upgrade.js) and
[the release verifier](../tests/verify-release.js). The pending
[upgrade change](changes/ensure-safe-dashboard-upgrades/proposal.md) retains its
first live release tasks until real final-candidate evidence passes.

Every public family and material behavior remains mapped for optional complete
verification. Default release checks cover changed contracts and consumers only.
Required preserved-install checks back up exact installed state, verify affected
expected JSON/recovery and restore the disposable installation. Fresh fixtures
and mocked gates cannot establish a required live upgrade pass. Unaffected
historical formats and all mobile profiles are not implicit release requirements.

## Review outcome and maintenance

The review filled missing builder operations, layouts, guided pages, generation
validation/cleanup/recovery, scene/access distinctions and camera/history detail.
It corrected theme-copy preservation, legacy unmarked YAML migration limits,
climate range stepping, vacuum command defaults and the preview-versus-video
distinction. The 0.6.0 candidate subsequently added the unified page manager
and the changes described above. The upstream reconnect change remains open.

For future tasks, read the linked contracts and source rather than copying every
option into a new spec. Update this map when adding/removing a public family or
surface, update the affected requirements and safe gallery together, and archive
only completed verified changes. Existing documentation is supporting material;
the binding contract wins over stale screenshots/examples. Counts and prior
release results are dated evidence, never substitutes for the next task's checks.

Use `npm run test:affected` (preview with `--plan`) as the default for
implementation, hooks, CI and publication. Include changed features and shared
consumers only. Full-suite and parallel execution require explicit requests;
`npm run test:full -- --parallel` is the comprehensive option. Live upgrade
checks apply only to changed persistence, migration, generated ownership or
installation paths, with affected baselines, expected data, recovery and cleanup.
Reuse validated unchanged scoped evidence and report omitted coverage honestly.
See [focused testing](../docs/docs/development/focused-testing.md).

Visual card movement uses the shared [`movePageCard`](../frontend_src/editor-model.js)
operation and [`editor-drag.js`](../frontend_src/editor-drag.js) Pointer Events handles.
[`canonical-page-model.test.js`](../tests/frontend/canonical-page-model.test.js),
[`editor-drag.test.js`](../tests/frontend/editor-drag.test.js) and the focused
[`editor-drag-checks.js`](../tests/editor-drag-checks.js) scenarios cover boundaries,
section transfers, cancellation, native input, layout and explicit moves.
[`test_page_generation.py`](../tests/components/marao_dashboard/test_page_generation.py)
checks stable sheets/raw/protected content. Source format and save/history APIs
are unchanged; live persistence probes retain exact backups and verify cleanup.

Navbar overflow keeps complete saved navigation lists and uses the shared renderer in generated and bounded-preview hosts. [The implementation checklist](changes/support-navbar-overflow/tasks.md), [independent route expectations](../tests/frontend/navbar-overflow.fixture.json), [configuration/history checks](../tests/components/marao_dashboard/test_navbar_overflow.py) and [mobile overflow checks](../tests/test-ha-navbar-overflow.js) cover partitioning, dismissal, focus, read-only interaction and preserved order. Release preparation requires scoped navigation/generator preservation checks when explicitly requested.

- Battery group severity: `entityGroupState.minimumReading`, shared battery palette and problem composition; focused `battery-groups` scope covers boundaries, recovery, safe live helpers and popup reachability.
- Access label geometry: shared `MaraoSlideToOpen`, focused `access-label` scope covers actual same-row text/thumb geometry at narrow/wide widths, both languages and the selected mobile text profiles.
- Visual editor rendering: focused `editor-rendering` scope covers section-local mutation, landing-only initial mounting, independent page expansion, complete unopened source preservation, current coordinates and JSON/drag continuity. Paired timing is private and bound to installed asset hashes.

- Uniform controls: the `control-grid` scope covers shared 174px minimum surfaces,
  equal rows, responsive preferred columns, generated/group hosts and preserved
  raw/automatic generation. Publication requires affected-format preserved-install
  proof when generated container types change.
- Factored verification retains reviewed geometry/behavior in one reference theme
  and appearance/state coverage in both themes. Compatible visits share assertions
  and editor alignment aliases canonical geometry. Explicit version-4 reuse
  independently selects current requirements and validates original dependencies,
  environment, captures and cleanup. Full/parallel execution remains explicit;
  final inspection is current. Historical reports/fixtures remain immutable.

## Selected implementation batch: 2026-10-18

- Compact section ownership extends `control-grid` to all owned content families,
  timeline/energy/events and native primary surfaces. Source section boundaries,
  automatic group starts/columns, structural rows and untouched raw dictionaries
  are covered by `test_control_grid.py` and `control-grid-checks.js`; released
  source identity and recovery remain in the existing preservation checks.
- Numeric history details use editable `frontend_src/history-data.js` and
  `history-chart.js`, local generated assets and exact dependency notices.
  `chart-details` selects independent data/renderer tests, local actual Chart.js
  and shared-popup browser checks, energy/history/native and action regressions.
- `editor-preload` covers scoped initial/context/History reads, shared idle JSON
  initialization, foreground promotion, draft preservation and explicit retry.
  `editor-drag` covers steady pickup, deliberate 16px edge approach and 8px
  reversal/cancellation through unit and native-input geometry checks.
- `camera` retains code, configuration, event-provider and preservation checks.
  Playback, synthetic live/slow-link/latency, HLS and native cancellation/handoff
  acceptance are permanently manual-only by user instruction (2026-10-23).
  Browser diagnostics record transport failures without treating them as passing
  checks or release blockers. Agents never perform production-camera validation.

This source/check inventory describes selected work; completion and executed
proof are recorded in each change's implementation record, not inferred here.

- Navbar frontend refresh uses the shared `MaraoNavbarCard` gesture and versioned
  `MaraoFrontendRefresh.js` recovery module. The early `MaraoNavigation.js` and
  shared navbar register before the deferred `MaraoRuntime.js` content graph.
  `test-navbar-startup-local.js` checks blocked/failed content, zero backend navbar
  compilation, all horizontal hold target families, view continuity and teardown.
  The `frontend-refresh` scope covers
  generated/native ownership, cancellation, native no-op fallback, Android
  current-entry reload, missing APIs, deadlines, dirty/offline preservation and
  actual stale-service-worker recovery. Safe examples remain under the one
  `/marao-dashboard` root; no entity actions or persisted-format changes occur.

- Narrow-phone section sizing: `control-grid` checks explicitly require two
  columns at 282px/322px/346px section widths and actual 320px/360px/384px
  normal/bold Rooms pages. Opt-in 384px profiles do not expand unrelated matrices. Existing narrow,
  enlarged-text, zoom, landscape, alignment and safe-gesture checks remain.
- Minimal camera presentation: `camera` plus shared builder/model checks cover
  the optional wrapping top title, exact `show_name` preservation, quiet healthy
  playback and conditional in-media recovery without replacing the native player.

Alarm layouts share `md_alarm_controls_card`: dropdown commits, grid disarm slides, legacy holds and code/access isolation are checked in [security tests](../tests/frontend/marao-security.test.js); additive child forwarding is checked in `test_generator.py::test_alarm_layout_forwarding_is_additive_and_validation_is_shared`.

Standalone native authoring is retired. `camera-editor` now selects builder form
and generated configuration checks; `retired-authoring` selects retired API/asset
and independent ownership assertions. `native_storage` conversion, recovery,
Home Assistant player and native gesture checks remain supported. Shared form
preservation lives in `editor-panel.test.js`; generated power/energy/access
configuration checks live in `test_page_generation.py`; isolated marker/alias
and collision assertions live in `test_retired_authoring.py`. The backup helper
retains its historical name because JSON and drag/overflow checks still use it.

### Sensor thresholds and secondary interaction feedback

Optional sensor `background_thresholds` are catalog-backed, validated in the shared
frontend model/runtime helper and Python page model, and preserved by generation.
Shared sensor appearance compares source values and uses contrasting literal-color
foreground. Access slides show request-local blue dispatch/pending/checkmark feedback
with explicit service outcomes. Builder-supported switch/climate/graph history uses
compact icon/default-hold entry; lights retain color controls only. Targeted checks:
card visibility, editor model/panel/JSON, security outcomes, generator threshold
preservation, and the reviewed gallery/upgrade inventory.

## Floor-plan and inline media development coverage

`floor-plan` selects the image-coordinate/model/upload/runtime checks in
`tests/frontend/floor-plan.test.js` plus relevant editor/compiler checks.
The fixtures use a synthetic image and safe helper lights under `ha-test/`.
Uploaded native image IDs are resolved into ignored disposable state. Source
format 2 and the immutable released native baselines remain unchanged.

Inline media reuses the existing controls. Targeted native-compiler checks cover
mode parity, independent occurrences, exact remote/volume/seek targets and orphaned
popup-link rejection; the shared card checks cover Now playing updates, empty and
unavailable states and artwork opt-out. Appearance and physical-device checks
remain manual; none of these declarations claim a comprehensive browser pass.

## Shared touch press feedback

`press-feedback` selects the shared lifecycle/quick-tap/nesting assertions in
[`press-feedback.test.js`](../tests/frontend/press-feedback.test.js) and narrow
existing action, hold, dropdown, navbar, event-control and floor-plan checks.
[`MaraoPressFeedback.js`](../custom_components/marao_dashboard/frontend/MaraoPressFeedback.js)
owns only visual acknowledgement and cancellation; components retain actions and
haptics. Global observation runs only while feedback is active. The owned-asset
build discovers this local module automatically.

Existing `/marao-dashboard/card-test` controls, room lights-off buttons, climate
dropdowns, media shortcuts, floor-plan examples and the shared navbar provide
manual examples. No new fixtures are needed. Check quick taps, nested actions,
native scrolling, fixed outer geometry and stationary Reduced Motion feedback;
camera playback/transport and embedded native controls are outside this change.


## People, summary sections and schedules

- People: `MaraoCollections.js`, `MaraoCards.js`, native catalog/composition/editor;
  `tests/frontend/collections.test.js`, native-card/editor assertions; fictional
  person fixtures under `ha-test/custom_components/marao_test_climate/people.py`.
- Summary sections: `MaraoCollections.js`, `MaraoGroupDetails.js`, shared group
  composition/editor; `collections.test.js` and retained-child runtime assertions.
- Schedules: `frontend_src/schedule-model.js`, `schedule-api.js`, `schedules-card.js`;
  `schedules.test.js`, bounded disposable `ha-test/check-schedules.mjs`.
  These exercise explicit owned fake resources, not real devices or production.

## Pending batch: location, People columns and camera events

- Current room: direct browser-local sensor choice (origin/dashboard/account scope), live Area filtering, explicit clear and a disabled question-mark pin when unresolved; `MaraoLocation.js`, `MaraoLocationPreferences.js`, `MaraoNavigation.js`, `frontend_src/location-settings.js`; targeted navbar/settings tests.
- People columns and fan icons: shared `MaraoCards.js` presentation, `MaraoCollections.js` validation and native editor/composition; collection/editor assertions and existing safe examples.
- Camera events: `MaraoEventModel.js` and the existing `MaraoFrigateEventsCard.js`, native event editor, popup column forwarding in composition/generator; event/editor and scoped page-generation assertions. Examples stay under `ha-test/` and `/marao-dashboard`.

## Combined November card and settings implementation

Activity is owned by `MaraoActivityModel.js`, `MaraoActivity.js` and shared card/detail-shell paths. The full 38-role audit in [the activity design](changes/add-filterable-card-activity/design.md) separates metadata from substantive dates. Focused [activity checks](../tests/frontend/activity.test.js) cover calendar ranges, meaningful events, evidence/metadata limits, partial failures and stale requests; card/native checks cover icons and propagation.

Room climate association and direct off are covered by room cases in `marao-card-visibility.test.js`, native composition and Python page-model checks. Retained color endpoints/artwork and glance wrapping use shared runtime CSS; appearance remains a manual watch item. `marao-slider.test.js` covers confirmed-only interpolation, reversal, independent targets, passive silence and cancellation. Current-room settings share resolver diagnostics and administrator-only browser choices, covered by navbar/settings tests. HBO Max/F1 TV extend the original ordered logo choices and flat package assertions. All additions preserve saved formats and historical fixtures.

Compact climate shares its intrinsic readings/target layout, selected humidity and popup toggle across native, generated, grouped and managed details. Climate runtime, native editor/composition, managed-popup preservation and Python model/generator assertions cover the additive options; routine appearance is manual. Glance uses scoped name/icon/value subgrid tiles with removable name/icon rows and unchanged Activity guards. Plex home groups returned first-level movie/show library contents into three independent open shelves with retained TV context, bounded batches and native scrolling; model/component assertions cover grouping, failures, rail state and unchanged launch dispatch.

Embedded popup content version 1: shared validation/context in `MaraoPopupContent.js`, template/copy helpers in `frontend_src/popup-content.js`, nested native draft UI in `popup-content-editor.js`, occurrence routing/composition and read-only `MaraoPopupView.js` mounting. `popup-layout.test.js` covers empty/version/legacy preservation, template entries, saved-child scope, copy conflicts and mounting cleanup; `native-card-editor.test.js` covers draft-only replacement, Automatic retention and child YAML cancellation/staleness. Select `--component popup-layout`; camera coverage here is configuration only.

Standalone Plex Library exposes `custom:marao-plex-library-card` in the native picker, with shared inline/popup library rendering and Plex setup. Existing Media cards retain their embedded library configuration without migration. See [standalone change](changes/add-standalone-plex-library/proposal.md).

Manual zone heating: Climate optional sensor/logical-switch bindings, version-1 per-output feedback and dispatch gating share `MaraoClimate.js`/`MaraoCards.js` across card and details. `climate-manual.test.js` covers sensor/permission/partial/action/preservation behavior. `manual-heating-reference.test.js` evaluates the actual HA decision template in `docs/examples/manual-heating/package.yaml`; `ha-test/check-manual-heating.cjs` provides the explicitly selected safe controller/recovery check on disposable HA. Production adapter installation/physical outputs remain with Chantre.
