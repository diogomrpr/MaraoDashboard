# Spec Delta

## MODIFIED Requirements

### Requirement: Scoped fullscreen shell

Marao SHALL hide Home Assistant's native top bar only while the active dashboard has a visibly usable Marao navbar. When it loses that surface or the user leaves, Marao SHALL release its changes to the native header and container layout, preserving prior styles, safe-area settings and native editor ownership. A recovery button alone SHALL leave native navigation available.

#### Scenario: The user navigates from Marao to native settings

- **WHEN** the active route stops being a Marao dashboard
- **THEN** the native header is restored
- **AND** the layout properties changed by Marao regain their previous values

#### Scenario: Home Assistant replaces the active view

- **WHEN** navigation or rendering replaces the Marao view container
- **THEN** the new active container receives the current safe-area layout once
- **AND** unrelated or retained native containers do not inherit Marao layout overrides

#### Scenario: The registered entry cannot execute

- **WHEN** an ordinary HA dashboard with native tabs opens in a fresh document and the registered Marao resource fails
- **THEN** HA's own header and available view tabs retain their native behavior, including navigating to a second view
- **AND** recovery remains available through the host's normal browser or Companion app facilities

#### Scenario: Marao gains and loses a usable navbar

- **WHEN** Marao has only a placeholder, an invalid configuration, a deliberately empty bar or a standalone cache control
- **THEN** HA's header remains under HA control
- **WHEN** Marao displays an enabled configured destination, directly or through its overflow menu
- **THEN** the dashboard can switch to its configured floating navbar and hide the native header
- **WHEN** the bar is removed or loses its last usable destination
- **THEN** Marao releases the header without a reload, including on a secondary view and for a non-admin user

#### Scenario: A healthy navbar survives an unrelated failure

- **WHEN** an optional renderer fails or a same-dashboard view is replaced while a valid floating navbar remains usable
- **THEN** the existing navbar keeps its routes and recovery action without exposing duplicate navigation
- **AND** an open modal retains exclusive input and native edit mode retains its own header
