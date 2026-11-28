## ADDED Requirements

### Requirement: Choose room pages as a lighting source
The native Room and light Entity Group editors SHALL offer same-dashboard page selection through HA's ordinary card Save and Cancel flow. A Room follows one named path and a light group follows one or more. Manual lists, member settings and custom layouts SHALL survive unrelated edits and switching back to manual membership.

#### Scenario: Select pages once
- **WHEN** an administrator saves a Room card following Living Room and a light group following Living Room and Office
- **THEN** both selections persist on reopen and later room-page edits need only their ordinary HA save

#### Scenario: Retain intentional customization
- **WHEN** the option is omitted or the user cancels an edit
- **THEN** the saved card retains its original configuration, including deliberately empty lists
- **AND** a group using authored popup content continues to use that content until the user chooses automatic details
