# Reduce the gap above iPhone dashboard content

## Why

Diogo reports a gap below the status bar on every Marao page in the iPhone Companion app. The main page also reserves space for shortcuts that users can already reach through the navbar.

## What Changes

- In any active fullscreen Marao view with a **positive effective top safe-area inset**, set `#view` top padding to exactly that inset. In Sections and Masonry, remove the first card's leading margin and its container's leading padding. At initial scroll, a card that is the first content on the page then meets the bottom of the safe area. Authored headers keep their place.
- **Changed default for saved dashboards, on every device.** Show the main-page refresh or administrator edit shortcut only when its respective existing boolean is explicitly true and the action is eligible. When neither qualifies, the DOM contains no `[data-marao-page-refresh]` and the row contributes zero height, padding and margin. Saving a change to the last enabled shortcut removes the row and its space without a page reload.
- Keep an enabled row in its existing top-right position above the main-page cards. It scrolls with the content and its buttons retain visible 48 × 48 CSS pixel targets. The first card follows the row.
- Keep editor access available with the row hidden. An administrator holds the horizontal navbar for two seconds, then chooses **Edit dashboard** in **Maintenance**. The same menu offers **Clear cache and refresh**. A regular user's hold refreshes directly. When an ordinary dashboard has no usable navbar, Home Assistant retains its native header and edit controls.

## Open questions for Diogo at GATE 1

1. **Inset scope.** Should we keep today's top spacing exactly at zero inset and go flush on every fullscreen device reporting a positive top inset, including iPads that report one (e.g. notched iPads), or go flush everywhere? The specs use the inset-based rule.
2. **Enabled row placement.** When shortcuts are enabled, should the row stay above the first card (first card then sits below the row) or move below the content? The specs retain the current position above the first card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `navigation-popups` defines the active view's top boundary, opt-in shortcuts and early recovery behavior.
- `mobile-theme-layout` qualifies its existing spacing requirement at the leading edge of positive-inset views.
- `visual-builder` aligns the existing shortcut settings and their displayed defaults with the runtime.

## Impact

The affected card set is the shared `custom:marao-navbar-card` and its dashboard-wide navigation surface. All card families consume the page layout. Individual card styling, inter-card gaps, popup geometry, bottom navigation and native header restoration are outside the layout change.

The v0.43.0 native bootstrap interprets omitted flags as enabled. Existing saved dashboards will still load and remain editable. Explicit true and false retain their meaning. A user who relied on omission can restore either shortcut in Marao settings. Omission now changes presentation at read time. No migration, backfill, format bump, generated dashboard rewrite or new setting is needed. The settings dialog and save paths write a shortcut flag only when the user changes that toggle.

Proposed release **0.44.0 (MINOR)** for the user-visible shortcut default change.

> Changed: the main-page edit and refresh buttons are now hidden by default. Turn them back on in Marão settings, or hold the navbar for 2 s, then Maintenance → Edit dashboard.

The planning baseline is `c48305a5c119295f9238eee388e15b68a63fe85b`. The source review and later iPhone watch list are in [the design](design.md) and [implementation tasks](tasks.md).
