## ADDED Requirements

### Requirement: One current-room source per device

Current room SHALL offer administrators one filtered Area sensor picker per account, origin and dashboard in this browser or app. It SHALL read only the chosen sensor and use the shared rooms map. Unresolved slots SHALL use a disabled question-mark pin.

#### Scenario: Choose a room sensor

- **WHEN** an administrator enables Current room
- **THEN** the same sheet lets them select a sensor reporting a usable current area
- **AND** measurements, scanner locations, unavailable readings and unrelated entities are excluded
- **AND** the local choice applies immediately and shared settings use Save

#### Scenario: No usable selection

- **WHEN** a sensor is cleared, missing, unavailable or lacks a valid room page
- **THEN** the slot stays disabled without a person lookup, previous room or Away destination
- **AND** loss of a signal does not erase the chosen source

#### Scenario: A selected sensor changes rooms

- **WHEN** the current area changes to another mapped area
- **THEN** the shortcut follows the corresponding page and waits for a tap
- **AND** no person, account presence or other device changes the destination
