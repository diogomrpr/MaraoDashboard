## ADDED Requirements

### Requirement: Dashboard appearance follows the host mode
Marão SHALL offer Original and Marão Nocturne for each dashboard, retain the Home Assistant light or dark mode and scope the selected appearance to the current dashboard and its overlays.

#### Scenario: An administrator chooses Nocturne
- **WHEN** the administrator saves Nocturne and Home Assistant changes mode
- **THEN** the dashboard, cards, charts, navigation and popups use the corresponding palette while preserving state and availability cues

#### Scenario: Nocturne is active in dark mode
- **WHEN** a client in dark mode opens a dashboard with Nocturne selected
- **THEN** all Marão card families, shared controls, group members, popups, charts and navigation use the dark Nocturne styling, including content mounted later
- **AND** card settings, action behavior, state indicators and unrelated Home Assistant surfaces remain unchanged

#### Scenario: A client switches to light mode
- **WHEN** Home Assistant switches to light mode while Nocturne is selected
- **THEN** cards and open details revert to the existing Nocturne light appearance without changing the saved selection

#### Scenario: A user leaves Nocturne
- **WHEN** the user returns to Original or navigates away
- **THEN** Marão releases its appearance overrides without losing unrelated styles
