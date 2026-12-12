## ADDED Requirements

### Requirement: Valve template resolution and preservation

Supported-domain resolution SHALL accept `valve` and map a selected `valve.*` without a template to `md_valve_card`. Generation and native composition SHALL render this template with `custom:marao-card` and bind its popup to the same entity. Only explicit Valve selection SHALL give a switch this presentation. Generation SHALL preserve existing templates, options, card order and explicit membership, including empty selections.

#### Scenario: An untemplated valve is selected for a room

- **WHEN** a room containing a selected native valve without an explicit template is composed or generated
- **THEN** the valve resolves to `md_valve_card` on `custom:marao-card`, with its own entity, authored name and a reachable popup for that entity

#### Scenario: Default and explicit switch choices coexist

- **WHEN** an ordinary switch and a switch explicitly assigned `md_valve_card` are generated or recomposed
- **THEN** the ordinary switch resolves to `md_switch_card` even if its name contains “valve”, and the selected switch keeps its Valve template, entity and options

#### Scenario: Two Valve instances have different targets

- **WHEN** two Valve cards on one page bind different entities and the user opens either popup
- **THEN** its header and every device command use only the selected card's entity ID

#### Scenario: A released dashboard is loaded

- **WHEN** existing native cards or supported historical descriptors contain explicit switch, Access, ordinary cover or Fan / exhaust valve choices
- **THEN** those selections, valid legacy aliases, options, order, empty selections and raw cards retain their previous behavior, including the existing implicit damper default
- **AND** installing the family does not rewrite user-owned dashboards or insert valves into saved or deleted selections

#### Scenario: Converting an old area after Valve becomes selectable

- **WHEN** a historical room has an area and no explicit membership, and its only eligible registry members are a valve and a switch
- **THEN** Python and JavaScript conversion produce the released membership for that input (the switch alone). Current generator defaults do not add the valve during historical conversion
- **AND** an explicit empty membership in that area still converts to an empty room
