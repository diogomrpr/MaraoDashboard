## MODIFIED Requirements

### Requirement: Compatible energy display units

Numeric power and energy readings SHALL allow source units or supported compatible target units per card. Selecting a target SHALL convert the value using its actual source unit before presentation; power and energy SHALL NOT be interconverted. Monetary readings SHALL retain their source currency. Formatting SHALL NOT change HA state, entity units, recorded values or action payloads. Water period cards SHALL default to the meter’s unit and allow explicit display units only within the m³/L pair.

#### Scenario: Watts are displayed as kilowatts
- **WHEN** an energy graph reads `1500 W` and the chosen unit is `kW`
- **THEN** its displayed numeric value is `1.5` with the `kW` unit rather than `1500 kW`

#### Scenario: Two cards use the same entity
- **WHEN** one selects `Wh` and the other `kWh` for an entity reporting `2500 Wh`
- **THEN** each retains its own equivalent display of `2500 Wh` and `2.5 kWh`
- **AND** the entity state remains `2500` in `Wh`

#### Scenario: Cost precision is configured
- **WHEN** a cost sensor reports `12.345 EUR` with two decimal places selected
- **THEN** it displays the rounded value in the same currency without implying an exchange rate

#### Scenario: A cubic-metre source is displayed in litres
- **WHEN** a water period records 1.25 m³ and `display_unit: L` is selected
- **THEN** the tile and sheet display 1250 L for that period

#### Scenario: A litre source is displayed in cubic metres
- **WHEN** a meter records 1250 L for that period and `display_unit: m³` is selected
- **THEN** the tile and sheet display 1.25 m³, using the existing locale and precision settings.

#### Scenario: A gallon meter displays gallons in Auto
- **WHEN** a cumulative meter records 2 gal during the period and `display_unit` is omitted
- **THEN** the tile and sheet show 2 gal for the period and the interval readouts use gal.

#### Scenario: A non-metric meter rejects an explicit metric display unit
- **WHEN** a meter reports gal, ft³ or CCF and `display_unit` is set to m³ or L
- **THEN** the editor rejects saving and the generator rejects generation with a localized error naming the source unit and explaining that this meter requires Auto
- **AND** the saved card and previously generated output are preserved.

## ADDED Requirements

### Requirement: Explicit water meter selection on Energy period cards

The existing Energy period card SHALL use the sensor explicitly configured by the user. An optional `variables.commodity` of `energy` or `water` SHALL select the commodity. With the override omitted, a `water` device class or a supported volume unit (m³, L, gal, ft³, CCF) SHALL select water behavior. The card SHALL validate the known source unit against the selected commodity before displaying consumption.

#### Scenario: Detect a water meter from either signal
- **WHEN** the user selects a cumulative sensor with device class `water`, or a cumulative sensor with a supported volume unit and no device class
- **THEN** the card and popup use water labels and use `mdi:water` as the default icon
- **AND** an explicit card icon takes precedence.

#### Scenario: An override resolves conflicting detection signals
- **WHEN** a cumulative sensor declares class `water` but reports kWh
- **THEN** Auto selects water and reports the incompatible kWh unit
- **AND** an explicit `commodity: energy` uses electricity rules with that kWh source.

#### Scenario: An override conflicts with the source dimension
- **WHEN** an author selects `commodity: water` for a kWh source or `commodity: energy` for an L source
- **THEN** validation identifies the meter, selected commodity and incompatible unit, including when metadata first becomes available after configuration
- **AND** the card neither falls back to Auto nor computes a quantity or estimate from the incompatible source.

#### Scenario: The binding is a flow rate

- **WHEN** a water card binds a sensor reporting L/min
- **THEN** validation identifies the sensor and reports that cumulative volume is required, and the card does not integrate the rate into a period total.

#### Scenario: Water preferences exist but the card has no usable sensor
- **WHEN** a configured entity is absent, reports `unknown`, or reports `unavailable`, even with an explicit water override and exactly one HA water source
- **THEN** the card shows the corresponding localized missing, unknown or unavailable state, disables detail navigation and shows no numeric consumption or cost
- **AND** it keeps the selected binding and never substitutes the HA preference meter.

### Requirement: Commodity-aware period card authoring

The native editor and generator SHALL accept the same water period configuration, including its contributors, display unit, precision and optional per-m³ price. Each known consumption source SHALL have a dimension compatible with the selected commodity. An optional contributor cost entity SHALL retain its monetary role. Newly exposed fields and validation messages SHALL support English and pt-PT.

#### Scenario: Generate a water tile and sheet
- **WHEN** a water card with a named litre contributor and an explicit display unit is saved and generated
- **THEN** both generated surfaces receive the selected meter, options and popup association, and reopening the editor preserves those choices.

#### Scenario: A breakdown mixes electricity and water
- **WHEN** an electricity meter has a volume contributor or a water meter has a kWh contributor, including with an explicit commodity override
- **THEN** saving and generation are rejected with a localized error naming the offending contributor ID, its unit and the expected parent commodity, even if the editor row is collapsed
- **AND** the saved card and previously generated tile and popup are preserved.

#### Scenario: A rate is supplied for the other commodity
- **WHEN** a water card supplies `cost_per_kwh` or an electricity card supplies `cost_per_m3`, including when both keys are present or cost display is off
- **THEN** validation rejects the configuration, identifies the incompatible key and the resolved commodity, and preserves the saved configuration.

#### Scenario: A water estimate needs an explicit price when no source matches

- **WHEN** water cost is enabled, `cost_per_m3` is omitted and no HA Energy water source has a `stat_energy_from` exactly equal to the selected meter ID
- **THEN** the editor shows a localized validation hint that `cost_per_m3` is needed to estimate the selected meter’s cost
- **AND** the author can save the otherwise valid card with the price omitted.

#### Scenario: Water options are invalid
- **WHEN** an author supplies an unknown commodity, an explicit water display target outside m³ and L (including kWh), or a negative, nonnumeric or nonfinite per-m³ rate
- **THEN** validation reports the invalid option without modifying the saved configuration.

### Requirement: Saved electricity period cards retain their released behavior

Existing supported electricity period configurations SHALL load, round-trip and generate the same output byte for byte for identical inputs, without a migration or insertion of water options. Electricity readings, cost precedence, grid tariff requests and labels, popup navigation and breakdown behavior SHALL retain their existing semantics.

#### Scenario: Reopen and generate a saved electricity card
- **WHEN** an existing electricity configuration with an omitted commodity is loaded and saved without edits, or its tile and popup are generated with the same inputs
- **THEN** serialized configuration and generated output match their pre-change equivalents byte for byte, including explicit emptiness, unknown fields and popup settings.

#### Scenario: Default and explicit electricity icons
- **WHEN** a saved electricity period card omits commodity and icon
- **THEN** its tile and popup retain the `mdi:flash` fallback
- **AND** a configured icon, including one set by a page template, still takes precedence.

#### Scenario: Render an existing electricity estimate or breakdown
- **WHEN** the same electricity card is rendered with fixed period data, currency, tariff, locale and clock as before water support
- **THEN** tile text, bar values, contributor labels and cost labels match their pre-change values, including the electricity breakdown's existing cost behavior.
