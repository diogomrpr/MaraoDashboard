## ADDED Requirements

### Requirement: Backend availability in a downloaded companion
Service controls SHALL use the optional read-only `window.__dashboardConnection` value and `dashboard-connection-changed` event when present. A connecting or offline backend SHALL prevent device commands and successful command feedback. Ordinary Home Assistant pages SHALL retain native connection checks.

#### Scenario: Replay keeps the local socket open
- **WHEN** the companion backend disconnects while saved entity states remain readable
- **THEN** commands are disabled, saved data and navigation remain usable, and reconnect enables eligible controls without replaying an interaction

#### Scenario: A saved device has no live reading
- **WHEN** the companion exposes `window.__dashboardEntityReady(entityID)` and the target has no usable live reading
- **THEN** saved details remain available for browsing, and device actions stay disabled even after other entities have refreshed
- **AND** companions without this signal still use their existing connection and state checks
