## ADDED Requirements

### Requirement: Explicit fail-closed manual heating actions
The frontend SHALL send only explicit switch.turn_on/off requests, once per completed user interaction, to the configured logical controller. Dispatch SHALL recheck connection, binding and contract. Start SHALL require positive permission and complete output availability. Stop SHALL remain independent of start permission and temperature validity. Browser lifecycle events SHALL NOT initiate heating or implement backend recovery.

#### Scenario: Viewing and losing connection
- **WHEN** a manual fallback card or popup is opened, updated, navigated or disconnected
- **THEN** no heating service is invoked and disconnected controls refuse dispatch

#### Scenario: Explicit start and stop
- **WHEN** the user completes an enabled start or stop interaction
- **THEN** exactly one corresponding explicit on/off request targets the selected logical switch
- **AND** reported errors are readable while physical status remains HA-confirmed

#### Scenario: Mismatched or unsupported controller
- **WHEN** metadata is missing/newer or its climate/temperature binding differs from this card
- **THEN** start is disabled and the mismatch is explained without retargeting another zone
