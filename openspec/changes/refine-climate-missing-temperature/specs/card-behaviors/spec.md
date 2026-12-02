## MODIFIED Requirements

### Requirement: Authoritative temperature and manual fallback

Climate SHALL use the configured actual-temperature sensor when present and the thermostat measurement otherwise. With a missing reading, the card, its Climate-owned details and its Climate group-member cards SHALL retain their normal layout, display `--` in the measured-value slot and replace the numeric target selector with one on/off control. Manual heating SHALL show confirmed output status and preserve the logical controller’s start and stop permissions.

#### Scenario: Climate retains an old measured temperature

- **WHEN** the bound sensor loses its reading while the thermostat retains a previous numeric measurement
- **THEN** the large measured value shows exactly two hyphens with a localized accessible description, and the switch occupies the usual target position
- **AND** the title, typography, spacing, configured humidity and activity line keep their usual positions on each surface

#### Scenario: A numeric sensor has stopped reporting

- **WHEN** the matching controller declares the reading stale even though the sensor still supplies a number
- **THEN** the same missing-reading presentation applies using the controller’s freshness decision

#### Scenario: Valid and legacy configurations

- **WHEN** a configured sensor or an unbound thermostat reports a valid temperature, including zero, and automatic ownership is active
- **THEN** Climate shows the measurement and its normal target controls with the existing mode and target feedback
- **AND** saved settings, explicit values and unknown fields are preserved
- **WHEN** an available unbound thermostat loses its own measurement
- **THEN** the measured value shows `--` and the switch follows that thermostat’s supported power actions and reported mode color

#### Scenario: Confirmed on and off while the thermostat remains in heat mode

- **WHEN** the manual outputs all report off, then all report on, then all report off again while the thermostat still reports heat
- **THEN** the whole card uses the normal off, heating and off backgrounds in that order, and the activity label follows the reported output
- **AND** the measured value stays `--` throughout and a service acknowledgement alone does not change the background

#### Scenario: A partial zone remains stoppable

- **WHEN** the controller reports mixed output states or cannot confirm the output
- **THEN** Climate uses a neutral background and a localized partial or unconfirmed status
- **AND** the same control offers Off when the bound controller can accept it, including during handoff

#### Scenario: A reading returns during manual handoff

- **WHEN** the sensor reports a valid value while the controller still owns the outputs
- **THEN** Climate shows the measured value and handoff status, keeps the stop action available when permitted, and restores numeric controls once automatic ownership resumes
