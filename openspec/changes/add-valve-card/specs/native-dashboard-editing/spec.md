## ADDED Requirements

### Requirement: Catalog-backed Valve card authoring

The Home Assistant card picker and Marao editor SHALL expose Valve as a distinct family with native valve and switch bindings. Catalog, visual/YAML editing and validators SHALL agree on the two permitted domains and preserve the selected template, entity, name, layout and unrelated options across edits. Valve SHALL expose neither Access modes nor a position option.

#### Scenario: An administrator adds Valve from the picker

- **WHEN** the administrator selects Valve in English or European Portuguese
- **THEN** the localized editor offers `valve.*` and `switch.*` entities and can save and reopen either binding

#### Scenario: Validators receive a native valve with no capabilities

- **WHEN** an administrator configures `md_valve_card` with a `valve.*` entity that reports no feature bits
- **THEN** native editor validation and Python page-model validation both accept the binding. Opening the saved card shows its state with no action rows

#### Scenario: A switch is explicitly assigned to Valve

- **WHEN** an administrator saves a switch binding in Valve, reopens it in Visual/YAML, and edits its name
- **THEN** the switch entity and Valve template survive alongside layout and unknown options, with only the requested name changed

#### Scenario: An incompatible entity or service override is supplied

- **WHEN** a Valve binding targets another domain, including lock, cover or input_boolean, or an authored action attempts to bypass fixed Open/Close dispatch
- **THEN** the native editor and Python descriptor validator report the unsupported binding or action with a localized reason. Generation rejects the invalid descriptor, and a raw card configured directly in HA sends zero device commands
