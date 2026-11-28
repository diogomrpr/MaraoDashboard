## ADDED Requirements

### Requirement: Motion follows confirmed dashboard navigation

Marao SHALL settle its circular highlight on the active visible route or More, and animate only the incoming content of a confirmed same-dashboard view change. Known ordering SHALL give the entrance direction. Ambiguous ordering SHALL use a fade. The floating controls SHALL remain operable throughout.

#### Scenario: A second navigation interrupts the first

- **WHEN** a user chooses another destination or goes Back while a transition is running
- **THEN** only the newest confirmed view and its active navbar slot settle
- **AND** initial mount, hash changes, ordinary state updates and native editing do not trigger page movement

### Requirement: Contextual detail entrances

Marao SHALL reveal menus from their trigger and animate explicit detail and filter changes once. Nested navigation SHALL preserve the sheet, the opener and the user's list position.

#### Scenario: Return from a detail

- **WHEN** a user opens a detail from a scrolled list and returns
- **THEN** the originating content and its scroll and focus are restored
- **AND** incoming data does not replay the entrance
