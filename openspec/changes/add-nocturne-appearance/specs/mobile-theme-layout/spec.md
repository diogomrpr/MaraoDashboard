## ADDED Requirements

### Requirement: Dashboard appearance follows the host mode
Marão SHALL offer Original and Marão Nocturne for each dashboard, retain the Home Assistant light or dark mode and scope the selected appearance to the current dashboard and its overlays.

#### Scenario: An administrator chooses Nocturne
- **WHEN** the administrator saves Nocturne and Home Assistant changes mode
- **THEN** the dashboard, cards, charts, navigation and popups use the corresponding palette while preserving state and availability cues

#### Scenario: A user leaves Nocturne
- **WHEN** the user returns to Original or navigates away
- **THEN** Marão releases its appearance overrides without losing unrelated styles
