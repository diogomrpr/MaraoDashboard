## ADDED Requirements

### Requirement: Recorded water use for the selected period

A water period tile and its detail sheet SHALL use recorded consumption from the explicitly selected cumulative meter. The existing HA-local day and month boundaries, elapsed-hour and calendar-day bars, missing-data and reset semantics, precision, and period navigation SHALL apply to water.

#### Scenario: A cubic-metre sensor supplies the day and month in Auto

- **WHEN** a meter reads 123.45 m³, the start-of-day reading was 123 m³ and the start-of-month reading was 120 m³, with complete coverage and no resets
- **THEN** with automatic units the day tile and popup show 0.45 m³ and the month tile and popup show 3.45 m³.

#### Scenario: A litre sensor supplies the day and month in Auto

- **WHEN** a cumulative L meter reads 123450 L, the day began at 123000 L and the month at 120000 L, with complete coverage and no resets
- **THEN** with automatic units the day tile and popup show 450 L and the month tile and popup show 3450 L.

#### Scenario: Recorder returns volume changes in a different unit from the meter

- **WHEN** a meter reports in L and Recorder serves a requested volume series in m³ with two hourly changes of 0.12 and 0.33
- **THEN** the day sheet shows 120 L and 330 L for those bars and 450 L for their combined usage
- **AND** selecting m³ shows 0.12 m³ and 0.33 m³ for the same bars, reusing loaded period data without another history request.

#### Scenario: Navigating water history

- **WHEN** the user moves from the current month to a previous month and inspects a day bar
- **THEN** the month sheet shows one interval per HA-local calendar day and the selected day's readout and contributors refer to that day
- **AND** Full month restores that month's totals, the tile keeps its current period, and Next stops at the current period.

#### Scenario: Recorder falls back to counter history

- **WHEN** volume statistics are absent and consecutive counter readings for an interval are 1200 L at the boundary and 1.45 m³ at the end
- **THEN** the interval contributes 0.25 m³ in m³ display, using each reading’s recorded unit before subtraction
- **AND** an interval without a usable baseline remains a gap, distinct from a measured zero.

#### Scenario: Counter reset with complete history

- **WHEN** a `total_increasing` meter has a 100 L boundary reading followed by 110 L, a reset to 3 L and a final 8 L before period end
- **THEN** the tile and sheet count 10 + 3 + 5 = 18 L for that period.

#### Scenario: Empty or failed history for a readable meter

- **WHEN** the current state is 123 m³ but Recorder supplies no statistics and history supplies no usable counter baseline
- **THEN** the tile and sheet show the localized empty-history state without a period value or estimate
- **AND** if the history request fails, they show a readable history error instead of an empty result.

#### Scenario: Only part of a month is covered

- **WHEN** recorded changes include 0 L and 25 L on two covered days and the other elapsed days have no usable data
- **THEN** the tile and whole-month sheet mark 25 L as approximate, the first covered day reads 0 L, and missing days show gaps with no numeric readout
- **AND** focusing a missing day never substitutes the whole-month total.

### Requirement: Water contributors follow the selected meter and interval

A water detail sheet SHALL show the configured contributors in order. It SHALL express each selected-period quantity in the main card's effective volume unit and use equivalent quantities for the circular comparison. The existing day focus, names, partial-data indicators and return to the whole month SHALL apply.

#### Scenario: Contributors use different volume units

- **WHEN** the main meter reports m³ and two named contributors record 250 L and 0.75 m³ for the selected day
- **THEN** their rows show 0.25 m³ and 0.75 m³ and the quantity comparison shows 25% and 75% of the configured quantities
- **AND** selecting L shows 250 L and 750 L for that same day.

### Requirement: Water costs require explicit opt-in

Water costs SHALL be requested and displayed only with `calculate_cost: true`. Estimates SHALL multiply unrounded period usage in m³ by finite nonnegative `cost_per_m3` or, if omitted, the tariff of the unique HA Energy water source whose `stat_energy_from` exactly matches the selected meter ID. Estimates SHALL be labeled as estimated and show the currency and rate in HA currency per m³. A valid configured contributor cost sensor SHALL take precedence for that contributor.

#### Scenario: A quantity-only breakdown has a price available

- **WHEN** cost is omitted or disabled and a water meter has contributors, a configured price or an available HA tariff
- **THEN** the tile, bars and contributor rows show volume, with no monetary values, cost placeholders or tariff text in the visible or accessible presentation
- **AND** the card requests neither Energy preferences nor monetary history for a configured contributor cost sensor.

#### Scenario: Price override on a litre meter

- **WHEN** 1500 L were recorded, cost is enabled and `cost_per_m3: 2` is set in HA currency EUR, even if HA has another price
- **THEN** the cost tile and its current-period sheet show an estimated 3 EUR, with a rate of 2 EUR/m³ in the sheet
- **AND** switching the display unit leaves the cost amount and rate equivalent.

#### Scenario: An explicit zero price is valid

- **WHEN** cost is enabled with `cost_per_m3: 0`, HA currency EUR and positive recorded usage
- **THEN** the estimate is 0 EUR at 0 EUR/m³ and the card does not request a fallback tariff.

#### Scenario: The selected meter has a water tariff in HA

- **WHEN** cost is enabled with no override, the selected meter has exactly one matching water preference with a fixed price of 3 EUR per m³, and the same period contains 1500 L
- **THEN** the card estimates 4.50 EUR before applying the configured display precision and identifies the rate as 3 EUR/m³
- **AND** a grid-import tariff in the same preferences has no effect.

#### Scenario: A matched water price entity uses litres

- **WHEN** the matched water source uses a price entity reporting 0.003 EUR/L, HA currency is EUR, cost is enabled, no explicit rate is set and the selected period records 1500 L
- **THEN** the card labels 4.50 EUR as estimated at 3 EUR/m³, including when that current tariff is applied to an earlier period.

#### Scenario: A contributor has a measured period cost

- **WHEN** cost is enabled, a contributor records 1 m³ and its selected-period monetary sensor reports 1.80 EUR at a current water rate of 2 EUR/m³
- **THEN** that row shows the reported 1.80 EUR as measured and contributors without a monetary sensor use the applicable estimate.

#### Scenario: Single HA water source for a different meter does not supply a price

- **WHEN** water cost is enabled, `cost_per_m3` is omitted, and HA's only water source has a tariff but its `stat_energy_from` identifies a different meter
- **THEN** the tile and sheet keep the selected meter’s available quantities visible and show a localized price-unavailable indication with no cost amount or estimate for that meter
- **AND** the card never uses the other meter’s tariff.

#### Scenario: An estimate has no usable price

- **WHEN** water cost is enabled, `cost_per_m3` is omitted, and the tariff lookup finds no exact match, multiple exact matches, or a single exact match with a price that is missing, unavailable, negative or denominated in an incompatible currency or unit
- **THEN** the requested estimate has a localized unavailable-price indication, and available water quantities remain visible without borrowing a grid price or showing a zero estimate.
