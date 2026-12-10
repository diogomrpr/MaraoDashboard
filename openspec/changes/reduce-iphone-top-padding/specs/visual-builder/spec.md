# Spec Delta

## MODIFIED Requirements

### Requirement: Optional cache reset shortcut
Native Marao dashboard settings SHALL offer the Show cache reset button toggle alongside Show editor button. The optional booleans `show_cache_reset` and `show_editor_button` SHALL preserve explicit true and false independently through supported editing, conversion, save and generation. Missing settings SHALL display as off without migration. Opening settings or saving an unrelated edit SHALL preserve each omission.

#### Scenario: Administrator disables the shortcut
- **WHEN** the administrator disables Show cache reset button and saves
- **THEN** navigation configuration contains `show_cache_reset: false`
- **AND** unrelated dashboard fields remain unchanged

#### Scenario: An existing configuration omits the option
- **WHEN** the editor opens the configuration
- **THEN** each omitted toggle displays off
- **AND** opening the editor alone does not alter the source

#### Scenario: An administrator restores a previously implicit shortcut
- **WHEN** an administrator explicitly enables either shortcut in Marao settings and saves
- **THEN** the selected flag is stored as true and the other flag retains its original value or omission
- **AND** opening settings or saving an unrelated edit does not materialize omitted shortcut defaults

#### Scenario: Explicit settings survive conversion
- **WHEN** a supported saved dashboard with `show_cache_reset: false` and `show_editor_button: true` is explicitly converted and compiled
- **THEN** the resulting configuration retains both boolean values and the settings show only the editor shortcut as enabled
