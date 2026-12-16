## ADDED Requirements

### Requirement: Preserve the optional dashboard appearance
Marão SHALL retain a supported dashboard appearance across generation and editing, accept original and nocturne, and use Original for configurations with no selection.

#### Scenario: Existing configuration
- **WHEN** a dashboard with no appearance is loaded
- **THEN** its existing appearance and dashboard configuration remain usable without migration

#### Scenario: An explicit appearance is authored
- **WHEN** a dashboard with an explicit supported choice is generated or edited
- **THEN** the selection remains in dashboard metadata alongside the existing navigation and shortcuts

#### Scenario: Unsupported selection
- **WHEN** an unsupported appearance is supplied for generation
- **THEN** validation reports the invalid value before writing the dashboard
