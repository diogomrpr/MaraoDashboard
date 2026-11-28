## ADDED Requirements

### Requirement: Follow saved room-page lights
A following card SHALL derive its members in selected page and card order from literal light bindings on Marao Light, HA Light and HA Tile cards, including native grids and stacks. The Room lighting state and lights-off action, and the light group's count, automatic details and actions SHALL use those unique IDs and existing availability rules.

#### Scenario: Add an already active light
- **WHEN** HA saves the new card on a followed room page
- **THEN** the room shows its active lighting state, its lights-off action includes the entity, and the group's active count and Active popup include it without a reload or second save
- **AND** reevaluating membership sends no service command

#### Scenario: Move or delete a light
- **WHEN** a lamp moves between two followed pages or appears on both
- **THEN** each room follows its own page and the group counts the lamp once
- **AND** after its last card is removed, its membership ends even if it is still assigned to the same HA area

#### Scenario: Missing referenced page
- **WHEN** a configured page path is missing or ambiguous
- **THEN** the card identifies the source problem and prevents actions on stale or partial targets
