## ADDED Requirements

### Requirement: Bounded feedback on ordinary device controls
Switch cards targeting switches or toggle helpers and Cover cards targeting ordinary blinds SHALL show the reported and requested values together with a localized accessible description. Climate cards and their details SHALL distinguish each requested mode or target from the reported setting. The slider fill, switch icon, measured temperature, activity and power readings SHALL continue to reflect Home Assistant reports.

#### Scenario: An action is accepted before the physical report
- **WHEN** a switch or blind action or a thermostat adjustment returns successfully
- **THEN** the request remains pending until a new matching entity report, rejection, loss of availability, owner removal or timeout
- **AND** mode and target confirmations remain independent across climate cards for the same thermostat

#### Scenario: A request is replaced
- **WHEN** the user changes the same setting again
- **THEN** the latest request owns its deadline and an earlier rejection cannot replace it or trigger an error notification
- **AND** an older timestamped reading cannot confirm the new request or roll back the latest reported value

#### Scenario: A device never confirms
- **WHEN** a switch fails to confirm within five seconds or a blind or climate setting within thirty seconds
- **THEN** the control returns to its last reported value and displays an unconfirmed notification
- **AND** neither timeout nor reconnection repeats the service call

#### Scenario: The target requires another interaction contract
- **WHEN** an action targets an access device, scene, unrelated entity, area, device collection or manual heating control
- **THEN** its existing safety and dispatch rules apply without inferring an ordinary switch or blind destination
