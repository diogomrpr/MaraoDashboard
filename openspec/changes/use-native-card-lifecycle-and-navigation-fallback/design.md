# Design

## Context

The registered HACS file already contains the ordinary cards, configured navbar and cache action. Four optional modules supply six specialty element names. Today the native dashboard controller walks the active view and the popup code inspects a sheet's card list to find those names. The existing camera-events picker adapter demonstrates that HA can request a renderer by mounting a card even before its configuration has been saved. [Home Assistant custom-card lifecycle](https://contributors.home-assistant.io/frontend/custom-ui/card/)

The shell and recovery code use different tests for navbar readiness. Shell hiding can accept a matching dashboard path, while recovery checks the size of the first button. A disabled current-room control can pass the second test. An empty bar on a secondary view can leave a regular user without either navigation surface.

## Goals / Non-Goals

Use HA's normal creation, state delivery and editing lifecycle on existing cards. Preserve the current floating bar, strict action protections, existing popups and the supported HA floor of 2025.12. Public card configuration, saved views and the dashboard-wide explicit camera preloading option are outside the change.

HA's native tabs provide the fallback wherever HA has a navigable view. A Sections footer is scoped to one view and was introduced in 2026.3. Adopting it would change layout coverage and the version requirement without solving a missing custom element. [HA Sections footers](https://www.home-assistant.io/dashboards/sections/#editing-the-footer) · [2026.3 release notes](https://www.home-assistant.io/blog/2026/03/04/release-20263/#other-noteworthy-changes)

## Decisions

### Register lightweight specialty elements in the existing core

Use one shared host implementation, with a registration for each public element name. The host owns the HA custom-card API and delegates rendering to an element with a private tag supplied by the existing optional module. Keep the current module boundaries so shared features reuse a download.

| Existing raw element | Optional module | Contract before download |
| --- | --- | --- |
| `marao-floor-plan-card` | `MaraoFloorPlanCard.js` | Size 6, or 12 for a full-page plan |
| `marao-schedules-runtime` | `MaraoSchedules.js` | Size 5 |
| `marao-state-timeline-card` | `MaraoRuntime.js` | Size 3, existing grid options and editor. Accept the historical `entity` and encoded `data-name` attributes and the enclosing host's HA state. |
| `marao-energy-period-card` | `MaraoRuntime.js` | Size 2, or 5 in a popup. Keep its editor and released entity and period options. |
| `marao-camera-events-card`, `marao-frigate-events-card` | `MaraoFrigateEventsCard.js` | Size 8, existing grid options, editor and stub configuration. Both names delegate directly to the same implementation. Keep one public picker entry. |

Retain the catalog adapters for timeline, energy, schedules and floor plans, including the distinction between `marao-floorplan-card` and `marao-floor-plan-card`. Their composition can hand the same raw configurations to the registered elements. Keep picker metadata, editor-loading hooks and sizing available without fetching the renderer. Preserve released module exports and direct resource entries. Public registrations have one owner regardless of resource evaluation order.

### Let a connected instance initiate the request

Store configuration and HA context in the host. Connect plus valid configuration from either supported input path starts the import. Reuse the version-pinned request cache and existing retry URL behavior. An explicit editor request can independently load its editor. Mount a single child with the latest configuration, HA state, owner and preview/edit restrictions. If the element disconnects or changes configuration before resolution, discard obsolete work. On reconnect, reuse the loaded module and attach the current child once. Each child retains responsibility for cleaning up its listeners and subscriptions.

Expose a localized loading state and a localized error with Retry at that card. Keep the original error available for diagnosis. A failed request becomes eligible for retry without repeated downloads on routine HA state updates. Core readiness must complete independently of renderers that themselves await the core.

Remove specialty discovery from the dashboard host, popup opening, catalog composition and the offline preview once all six tags are registered. Use the same lifecycle in the offline preview through its existing bundled import mapping. Preserve navigation host discovery, popup coordination, and the explicit dashboard-wide camera preload selection. Those operations have separate purposes.

### Hand off the native header only to a usable navbar

Share one readiness check between shell hiding and the temporary recovery button. Evaluate the live surface in its owning dashboard after layout. Require a connected, visible, correctly configured navbar with a rendered enabled destination, or a usable overflow button leading to an enabled destination. Check all destinations, including current-room when available. Dashboard identity, a nonzero host rectangle, an edit shortcut, or a cache-only button is insufficient evidence.

Reevaluate after an existing render, layout, route, host replacement or controls update. Avoid shell changes during temporary modal input protection. Native editing keeps the HA header, and the existing full-page historical editor retains its own ownership rules. Release only Marao's header and layout overrides when usability is lost. Preserve original values and priorities, and respect HA's native subview, visibility and back-button rules. Keep a working navbar through an ordinary same-dashboard view replacement. Independent metadata, popup or specialty errors must not prevent the saved navbar from mounting.

## Risks / Trade-offs

- **A late import can target a detached preview.** Exercise reconfiguration and disconnect while a download is held, then verify the affected instance receives only its latest state and dispatches no action.
- **Public tags can accidentally delegate to each other.** Have both event aliases use a private implementation, guard registrations, and preserve the historical direct-entry path. Test readiness by the rendered child or visible state, since private renderer fields disappear from the public host.
- **A fully unavailable entry cannot run Marao recovery.** An ordinary HA dashboard retains the navigation its own configuration supplies. Document the independent Companion app cache reset and browser hard refresh. A historical strategy that needs Marao to generate its views cannot supply those views in this failure mode. [HA cache recovery](https://www.home-assistant.io/faq/browser/)

## Migration and rollout

This is a frontend-only change. Existing raw YAML, storage dashboards and historical generated configurations keep their public card types, route data and unknown fields. Install the final package on the disposable test instance using the compatible frontend sync. If rollback is required, use the existing matching package-and-data recovery procedure and preserve subsequent user edits.
