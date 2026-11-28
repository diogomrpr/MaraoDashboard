# Tactile dashboard navigation and controls

## Why

The floating navbar stays mounted across page changes but its selected icon jumps. History details accept taps while the state timeline captures a finger immediately. A shared motion vocabulary can show the destination, the exact reading under a finger, and the confirmed state of a light.

## What Changes

- Move the active navbar highlight between destinations, reveal overflow from More and give confirmed page changes a short directional entrance.
- Add tap and horizontal scrubbing to numeric, power and energy details. Share gesture intent with the state timeline. Update the local reading during a drag and commit once on release.
- Blend confirmed light surfaces and fixed floor-plan lights. Highlight the thumb while a user adjusts brightness or color.
- Give explicit menu, filter and detail changes a short entrance. Retain the sheet, its scroll position and the user's place on Back.

## Capabilities

### Modified Capabilities

- `navigation-popups` covers route confirmation, active-route feedback and detail navigation.
- `camera-history-content` covers chart and timeline gestures and recorded readings.
- `mobile-theme-layout` covers confirmed light tint, stationary hit targets and Reduced Motion.

## Impact

Navbar, overflow, ordinary dashboard views, sheets, dropdowns, Activity, forecast, media and camera-event details, light cards, floor plans and history charts share these behaviors. Other daily cards inherit applicable controls. Settings and editors inherit shared menu changes. Existing room gradients, security gestures and cover-position smoothing retain their own semantics.

The implementation uses browser APIs and existing shared owners. The dashboard format, native card configuration, generated YAML, templates and service API remain compatible with supported installations. Implementation and verification target the isolated preview before promotion to disposable Home Assistant.
