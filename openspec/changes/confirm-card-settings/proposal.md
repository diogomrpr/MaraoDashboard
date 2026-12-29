## Why

The switch gives no indication that a toggle is waiting for a device. A blind can keep a requested position after rejection. A thermostat already previews its settings, but its updating message hides the difference from the latest report.

## What Changes

- Show the latest report and the requested setting together on ordinary switches, toggle helpers, blinds and climate mode and target controls.
- Bound each request, handle late replies and preserve the existing dispatch and access rules. Keep measured readings authoritative.
- Reuse existing controls, configuration, localization and Home Assistant notifications. No new settings or migration are needed.

## Capabilities

### Modified Capabilities

- `entity-state-actions` gains bounded, accessible feedback for these requests.
