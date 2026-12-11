# Design

## Context

Source observations at `c48305a5`:

| Owner | What it does today |
| --- | --- |
| `custom_components/marao_dashboard/frontend/MaraoNavigation.js:127` and lines 1004–1013 | The active `#view` receives `max(normal, safeArea("top")) !important`. This replaces HA's native header calculation. The native 56px header and the inset are not being added together. An ordinary padding value can still win the maximum. |
| `MaraoNavigation.js:651–686` | On the first configured view or its root URL, `view.prepend(this._pageRefresh)` puts the shortcut row above the content. Its 60px minimum includes 12px of top padding and a 48px button. Removing the host removes that entire box. |
| `frontend/themes/MaraoDashboard/marao-dashboard.yaml:6–8` in the shipped integration | The Masonry card-margin token is 15px and the Sections row-gap token is 12px. The reported Sections container padding and Masonry leading margin belong to the HA layout tree. Token values alone do not measure a particular phone or identify every wrapper in the installed HA version. |
| `frontend_src/native-bootstrap.js:48–51` and `frontend_src/dashboard-settings-dialog.js:154` | Ordinary dashboard bootstrap normalizes missing flags to true. The settings dialog also displays missing flags as true and uses that default when comparing changes. The row itself interprets omission as true for direct navbar configurations. |

## Goals / Non-Goals

At initial scroll on a card-first page, the target distance from the lower safe-area boundary to the card's top edge is 0 CSS pixels. A configured view header or an explicitly enabled shortcut row can precede that card. Panel views share the shell inset but receive no Sections or Masonry card-spacing rule. The flush layout requires an active fullscreen Marao view and a positive effective top inset. Shortcut visibility applies across devices and orientations.

## Decisions

### Give the page one owner for top clearance

Use the existing fullscreen owner in `MaraoNavigation.js:935–1015`. Use the existing inset lookup on the active view: local `--marao-safe-area-inset-top`, inherited HA `--safe-area-inset-top` / `--app-safe-area-inset-top`, then `env(safe-area-inset-top, 0px)`. For a positive effective inset, use exactly that length for `#view` top padding. An explicit local zero ends the lookup even over a positive browser fallback. At zero, use today's `max(normal, safeArea("top"))` calculation and original layout margins and padding. Re-evaluate the branch when the local inset changes, including positive to zero while the view stays mounted.

Put the decision in one pure predicate, `shouldFlushTop(effectiveInsetPx, isActiveFullscreenView)`. It returns true exactly when the view is active in fullscreen and the resolved inset exceeds zero. The fullscreen owner toggles a single presence attribute, `data-marao-top-flush`, on the active `#view` from that result. Gate all flush CSS on that attribute, including the leading rules inside the HA layout shadow roots. Remove the attribute when the inset drops to zero or the view loses ownership. Reuse shell ownership and restoration, including the original inline priority, on view replacement, edit, disconnect and exit. Leave the existing side and bottom branches, popup bounds and navbar offset outside this override.

### Remove only the layout's leading decoration

Within the positive-inset branch, inspect the first visible card and the HA layout container that positions it in each layout. Follow the Sections and Masonry shadow roots, including the first occupied column and any intervening wrapper that contributes a leading gap. Both layouts must yield a computed card `margin-top` of `0px` and container `padding-top` of `0px`. Scope the reset to the leading edge and release it with the shell. Subsequent cards, section rows and nested stacks retain their existing gaps.

In both supported Sections markups, collapse empty sections only before the first visible section with a visible card, badge or authored visible background, and restore them when flush layout ends.

Keep the existing prepend operation on every device. The top-right row can mount as soon as navigation is ready and scrolls with the page. When shown, its own box precedes the first card. When hidden, no row, spacer or compensating padding remains.

### Resolve each existing flag independently

Only explicit boolean true opts in. The settings dialog tracks changes per toggle. Every save path writes only the shortcut flags the user changed, preserving each untouched flag’s original presence and value. Pass optional flags through native bootstrap without manufacturing true values. Use the same defaults for display, change detection and click-time eligibility. Render the row only on the main page and only for a currently usable shortcut. An admin-only pencil with no editor target cannot reserve a row. Dropping the last action removes the host itself. Retain the current localized labels, 48px controls, single dispatch and protection during editing, preview, modal ownership or a refresh.

Trace a settings save through the mounted native host's configuration update (`frontend_src/native-bootstrap.js`), navigation reconciliation and `_syncPageRefresh()`. Enabling either eligible shortcut mounts one row. Disabling one leaves the other available. Disabling the last removes the marked element from the view in that same update, without reloading the document.

For ordinary dashboards, hold the navbar for two seconds and select **Maintenance → Edit dashboard** to enter HA's native editor, or **Marao settings** to re-enable a shortcut. On hosts that supply a legacy editor path, Edit uses that actual path. Regular users retain direct hold-to-refresh. These paths are independent of both flags (`MaraoNavigation.js:541–595`, `MaraoFrontendRefresh.js:4`). With no usable navbar, the fullscreen owner yields the header to HA (`MaraoNavigation.js:953–959`). Preserve deliberately empty navigation.

### Keep the saved representations

| Saved value for each flag | Settings and runtime after the change | Stored value on read or unrelated save |
| --- | --- | --- |
| Missing | Off. Existing users can turn it on again. | Missing |
| `false` | Off | `false` |
| `true` | On, subject to role, route and interaction guards | `true` |

The ordinary schema and validator already accept optional booleans. Conversion in `frontend_src/ordinary-model.js:202` and compilation in `frontend_src/compile-dashboard.js:35` preserve presence. The v0.23.4 ordinary source/expected fixture pair preserves explicit refresh false and editor true. The native compiler test also covers omitted flags. The historical Python generator forwards its supported cache flag when present. Keep these data and output shapes, unknown fields, routes and historical source intact. No migration or dashboard rewrite is necessary. A package rollback restores the old interpretation of omitted values.

Use the existing settings form, update current EN/PT guidance and any exposed default descriptions, and rebuild shipped assets from their authoring sources. Retain the read-only status of historical strategy sources. Align current user documentation and the quality guide's ordinary-spacing wording.

## Overlap with baseline and active changes

| Change under `openspec/changes/` | Contract to carry forward when synchronizing specs |
| --- | --- |
| `optional-cache-reset-button` and `configurable-main-page-shortcuts` | This proposal supersedes their enabled-on-omission wording for both flags, including the editor toggle, early recovery examples and settings guidance. Keep independent booleans, explicit values, empty navigation, role checks and existing click guards. |
| `admin-navbar-maintenance-menu` and `refresh-frontend-from-navbar-hold` | Maintenance remains independent of shortcut visibility. Its reference to a default-on pencil follows the new opt-in default. The older three-second hold and guidance were superseded by the current two-second hold. Administrators open Maintenance and regular users refresh directly. |
| `prioritize-navbar-startup` and `consolidate-current-room-settings` | Keep navigation available before optional content. The top-right recovery example requires explicit refresh opt-in. Only eligible edit/refresh actions can occupy the shared row. |
| `use-home-assistant-dashboard-editor` and `use-native-card-lifecycle-and-navigation-fallback` | Preserve native editing, its visible header and the usable-navbar ownership gate. At sync, carry the shortcut defaults into the native dashboard-wide settings contract if the historical visual-builder requirement has been removed. Keep the dedicated builder retired. Preserve exit and replacement cleanup when merging the fullscreen deltas. |
| `fix-android-navbar-safe-area` | Uses the same inset lookup for the bottom edge. Keep its Android bottom gap, iPhone bottom offset, fallback page clearance and popup padding. The positive-inset branch changes the viewing surface's leading edge only. |

The three deltas use requirement names from the current baseline. On future synchronization, reconcile the overlapping text by requirement name with the precedence above, including the shortcut settings and Maintenance references in the older changes. The current planning revision leaves the baseline and sibling changes in place.

## Options considered

- **A (proposed).** Make `#view` the sole owner of top clearance at exactly the positive inset, remove only the first item's leading spacing in Sections and Masonry, and omit the shortcut row from the DOM unless an eligible shortcut is explicitly `true`. This requires targeting each layout's first item, but achieves the 0px gap and preserves spacing between cards.
- **B (smallest change).** Default both existing flags to off, or set both to `false` in the dashboard. This removes the roughly 72px shortcut row with minimal effort, but keeping the `#view` `max()` rule and layout spacing leaves a 12px Sections or 15px Masonry leading gap, which fails decision 3's 0px target.
- **C (theme tokens only).** Setting `ha-view-sections-row-gap` and the Masonry card margin to `0` in the Marao theme would make the first card flush with a theme-only edit, but would also collapse the required gaps between later cards.

Use the effective top inset as the only layout trigger within the active fullscreen view. iPhone landscape reports a zero top inset, which already selects ordinary spacing. A positive host override is deliberate and selects flush spacing on any device. This gate needs no user-agent, Companion bridge or orientation detection.

## Risks / Trade-offs

- **HA layout internals can change.** A hidden placeholder or nested card is a poor anchor for a leading-margin rule. Scope to the layout-owned first visible item and review both layout types, including direct entry and active-view replacement.
- **Saved omission changes what users see.** Document the two-second Maintenance path and how to opt back in. Keep explicit values and omissions intact when settings are merely opened or unrelated fields are saved.
- **Installation and device evidence answer different questions.** The future frontend-only sync verifies served assets. Diogo's Companion app check establishes the physical status-bar alignment. The planning artifacts supply neither result.

- QA loop 3 (N4, Diogo iPhone check): with the shortcut row enabled and a positive inset, the row itself is the flush first item (0px below the safe-area boundary) and the row-to-first-card gap is the ordinary card/section gap; row-disabled layout unchanged.
- Known limitations accepted for 0.44.0 (Lead, loop 3): with the shortcut row on, an authored view header or badges get about 24px from the row; an active authored sidebar tab on a phone gets 0px; the gap is measured once and refreshes only on resize or reload. These are deferred to a follow-up hardening change and are outside the buttons-on scenario.
- QA loop 4 (N5, Diogo iPhone check): the flush target with the shortcut row on is the visible button top, not the row box; the row min-height, centring and button margins must not offset the buttons.
