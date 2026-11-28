# Proposal

## Why

Marao’s current page entrance travels 12 CSS pixels in 180 ms. Its easing curve completes about 97% of the travel by halfway, leaving less than half a pixel to see. A smoother glide and a clear finish to light toggles and chart selections would make these everyday interactions easier to follow on a phone.

## What Changes

- Glide the navbar circle to the selected icon in about 320 ms. Bring the confirmed destination into place over about 340 ms and 24 CSS pixels. Both settle smoothly at their targets and respond to a second tap immediately.
- When Home Assistant confirms a local on/off toggle, show one brief ring around the bulb on the light card or floor-plan marker that initiated it. Keep existing contrast-safe tints and direct dimmer and color tracking.
- When a user selects a chart reading, emphasize the actual point or energy interval for about 280 ms. Keep the readout immediate during a drag and visible after the cue finishes.
- With Reduced Motion, present the same destination, confirmed state and selected reading immediately. Review the three interactions together in the existing Lights, Energy and Activity gallery at normal playback speed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `navigation-popups` gains a visible, interruptible smooth glide for the active route and arriving dashboard page.
- `mobile-theme-layout` gains an on/off confirmation cue local to the initiating light control.
- `camera-history-content` gains a completion cue for explicit selections in numeric history, power and energy detail plots.

## Impact

This follows [the first dashboard motion change](../add-dashboard-interaction-motion/proposal.md). It covers the floating navbar, the incoming Home Assistant view, individual light-card controls (including those used in light lists), fixed floor-plan light markers, and interactive chart details. Shared press timing, sheet and menu entrances, room gradients, compact sparklines, timelines and passive updates are outside this revision.

The change uses the existing JavaScript, CSS and browser animation APIs. Existing released dashboards pick up the presentation through the same frontend owners. Their configuration, generated layout, public APIs and saved state need no migration.
