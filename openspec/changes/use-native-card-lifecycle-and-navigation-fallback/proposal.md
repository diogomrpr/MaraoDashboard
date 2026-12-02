# Let Home Assistant mount specialty cards and provide fallback navigation

## Why

Home Assistant already creates cards when a view, popup or editor needs them. Marao also walks the saved view looking for specialty card types. That duplicates Home Assistant's work and can download a renderer for a card that never appears. The floating navbar also takes control of the native header before confirming that the user has a usable Marao destination.

## What Changes

- Register lightweight elements for the shipped specialty card types in the existing HACS entry. A connected card requests its renderer. Duplicate instances share the download, and a failure can be retried at the affected card.
- Let Home Assistant create cards in ordinary views, native containers, popup contents and editor previews. Remove view and popup traversal used solely to select JavaScript downloads.
- Keep the configured floating navbar and guarded cache button. Hide Home Assistant's own header only while the current dashboard has a usable Marao navbar. Release the header when the navbar disappears or fails.
- Keep the single-file startup verified on the disposable instance. Ordinary cards and navigation continue to work when optional scripts fail. On a cold load where the entry itself is unavailable, an ordinary dashboard retains Home Assistant's own navigation.

## Capabilities

### New Capabilities

### Modified Capabilities

- `integration-lifecycle` gains a contract for loading specialty renderers through the Home Assistant card lifecycle.
- `navigation-popups` tightens the existing scoped fullscreen shell requirement so native navigation remains available during a failed handoff.

## Impact

The affected families are floor plans, schedules, timelines, energy periods and camera events, including raw card names, catalog adapters and historical aliases. Shared consumers include the native picker, embedded sheets, the offline documentation preview and the dashboard shell. The public card types, saved configuration, normal card appearance, routes and HACS entry URL are preserved. No dashboard regeneration or data migration is required.

This follows the single-file work in [Prioritize navbar startup](../prioritize-navbar-startup/proposal.md), using commit `31c827c0` as the implementation baseline. The screenshot motivated the failure cases. The exact cause on the external installation is unknown.
