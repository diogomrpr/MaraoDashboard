# Spec Delta

## MODIFIED Requirements

### Requirement: Optional cache reset shortcut
Native Marao settings SHALL offer Show cache reset button and Show editor button. Editing, conversion, save and generation SHALL preserve the optional booleans `show_cache_reset` and `show_editor_button` independently. Omitted flags SHALL display as off without migration. The dialog and all save paths SHALL write only flags the user changed and preserve each untouched flag’s value or omission.

#### Scenario: Administrator disables the shortcut
- **WHEN** the administrator disables Show cache reset button and saves
- **THEN** navigation configuration contains `show_cache_reset: false`
- **AND** unrelated dashboard fields remain unchanged

#### Scenario: An existing configuration omits the option
- **WHEN** the editor opens the configuration
- **THEN** each omitted toggle displays off
- **AND** opening the editor alone does not alter the source

#### Scenario: Saving with an untouched toggle
- **WHEN** an administrator saves settings with either shortcut flag absent and its toggle untouched, including when changing the other shortcut or an unrelated field
- **THEN** the untouched key remains absent from the saved configuration, with neither false nor true written for it

#### Scenario: An administrator restores a previously implicit shortcut
- **WHEN** an administrator explicitly enables either shortcut in Marao settings and saves
- **THEN** the selected flag is stored as true and the other flag retains its original value or omission
- **AND** opening settings or saving an unrelated edit does not materialize omitted shortcut defaults

#### Scenario: Explicit settings survive conversion
- **WHEN** a supported saved dashboard with `show_cache_reset: false` and `show_editor_button: true` is explicitly converted and compiled
- **THEN** the resulting configuration retains both boolean values and the settings show only the editor shortcut as enabled
