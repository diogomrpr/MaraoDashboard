## ADDED Requirements

### Requirement: Authoritative temperature and manual fallback
Climate SHALL offer optional actual-temperature-sensor and logical-manual-switch bindings. Legacy configurations SHALL retain existing behavior. Missing, invalid or controller-declared stale readings SHALL replace retained climate measurements with localized missing-temperature guidance in card and owned popup. Manual controls SHALL show confirmed output state; valid readings SHALL retain normal climate controls.

#### Scenario: Climate retains an old measured temperature
- **WHEN** the bound real sensor has no valid reading but climate still reports its last measurement
- **THEN** card and owned popup show the missing-reading explanation and manual controls instead of the retained temperature and unusable numeric target controls

#### Scenario: A numeric sensor has stopped reporting
- **WHEN** the bound sensor still has a numeric value but its associated controller explicitly reports temperature_valid false under the configured freshness policy
- **THEN** the card treats it as missing without inventing an age threshold

#### Scenario: Valid and legacy configurations
- **WHEN** temperature becomes valid, or the card has no new configuration
- **THEN** normal climate controls remain available with existing target/mode pending behavior
- **AND** saved unknown fields and explicit settings remain unchanged

#### Scenario: A partial zone remains stoppable
- **WHEN** only part of a group has confirmed the requested state
- **THEN** the card shows partial/unknown physical state without optimistic success and keeps Off reachable while the logical controller and connection are available
