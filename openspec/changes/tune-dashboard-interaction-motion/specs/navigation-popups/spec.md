# Spec Delta

## ADDED Requirements

### Requirement: Smooth travel between dashboard destinations

For a same-dashboard destination change, the active-route circle SHALL glide to its target in about 320 ms with continuous travel and no overshoot. When Home Assistant mounts the matching view, the incoming content SHALL glide horizontally from about 24 CSS pixels away over about 340 ms for a known direction, or fade for an ambiguous direction. A new input SHALL take effect immediately.

#### Scenario: Move between adjacent routes and go Back

- **WHEN** a user selects the next visible destination
- **THEN** the circle starts moving as the route changes and the page starts its entrance as soon as its mount is confirmed
- **AND** the travel remains visible through the middle of the glide, both settle exactly at their targets, and the navbar and its 48 CSS pixel controls stay anchored
- **WHEN** the user goes Back
- **THEN** the incoming page moves in the reverse direction and the circle returns to the previous icon

#### Scenario: Redirect before the first glide finishes

- **WHEN** the destination changes again mid-glide with the same navbar geometry
- **THEN** the circle continues from its drawn position toward the latest visible destination or More
- **AND** only the latest confirmed page completes its entrance, with the destination controls usable throughout

#### Scenario: A route has no reliable direction

- **WHEN** a confirmed page change has ambiguous ordering
- **THEN** the incoming content fades in place and the active visible slot or More identifies the destination

#### Scenario: Navigation settles immediately with Reduced Motion

- **WHEN** Reduced Motion is enabled before or during a route change
- **THEN** the active circle and confirmed page take their final positions immediately
- **AND** initial mount, popup hash changes, editing and background reports do not replay the glide
