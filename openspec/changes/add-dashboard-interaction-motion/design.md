## Context

The clean starting revision is `8e0b081f`. The dashboard already retains a floating navbar, performs localized press feedback and separates a requested value from reported state. Design review uses the isolated `dashboard-motion` proposal.

## Decisions

- Animate the confirmed incoming HA view only once. Initial mount, editing, hash navigation and data refreshes stay stationary. More is the active slot for hidden routes. Cancel superseded motion on navigation, teardown or a motion-preference change.
- After 10 CSS pixels of predominantly horizontal travel, use a chart-local preview of a real sample or interval. Keep vertical panning and pinch zoom native. Separate the preview cursor from the committed timestamp, statistics queries, announcements and haptics.
- Keep the same DOM controls through a light-color adjustment. Use reported light state and existing configured colors. Snap on availability or foreground-contrast changes.
- Use short native transitions at existing selection and drill-down owners. Keep playback, form controls, strict access slides and security holds under their existing owners. Represent reduced motion with immediate positional and color changes.

## Verification

Use fictional chart and light data, one mobile-sized navigation path and reduced-motion variants. Check the selection lifecycle and preserved scroll/focus. The isolated gallery models three views for this scenario. Verify an actual Home Assistant page switch after approved promotion. Motion uses existing configurations, service calls and installed runtime dependencies.
