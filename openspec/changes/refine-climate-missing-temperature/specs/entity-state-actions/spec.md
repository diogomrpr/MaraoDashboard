## ADDED Requirements

### Requirement: Thermostat power control without a measured temperature

For an available thermostat with no manual bindings and no finite current temperature, Climate SHALL offer only a power action supported by that entity. Activation SHALL recheck the entity, connection, current mode and capabilities, then send one explicit command. Cards with manual bindings SHALL continue to use the logical-controller action contract.

#### Scenario: Thermostat exposes native power

- **WHEN** the user activates the switch and the thermostat supports the required native On or Off action
- **THEN** Climate sends the corresponding `climate.turn_on` or `climate.turn_off` once to that thermostat

#### Scenario: Thermostat exposes only HVAC modes

- **WHEN** native power is unavailable and the user turns an active thermostat off
- **THEN** Climate requests the advertised `off` mode if supported
- **WHEN** the thermostat is off and advertises exactly one non-off mode
- **THEN** activating On selects that mode
- **WHEN** the requested direction has no supported, unambiguous mode
- **THEN** that direction is disabled and sends no service call

#### Scenario: Controller or connection unavailable

- **WHEN** manual bindings are configured and the controller lacks permission or compatible feedback for starting heat
- **THEN** the switch cannot start heating through either the controller or the native thermostat, and an eligible stop remains available
- **WHEN** the dashboard is disconnected
- **THEN** the control sends no command
