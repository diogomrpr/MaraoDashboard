# Water meters in the Energy period card

## Why

Diogo wants to read today's and this month's water use from one cumulative meter. The existing card already calculates interval consumption and opens a navigable detail sheet, but its Recorder request, contributor rows and tariff calculation assume electricity.

## What Changes

- Extend the existing Energy period tile and popup to the water meter the user selects. Detect water by device class or volume unit, with an optional `variables.commodity` override.
- Derive day and month totals, interval bars and contributor quantities from recorded changes or usable counter history. Default to the main meter’s source unit and show gaps when coverage is missing. Support m³, L, gal, ft³ and CCF sources. Use `variables.display_unit` only with m³ or L sources, to display either metric unit. For gal, ft³ and CCF sources, the editor and generator reject an explicit target with a localized error directing the author to Auto.
- Enable water costs only with `calculate_cost: true`. Use `cost_per_m3` first. If omitted, use a tariff only from a single HA Energy water source whose `stat_energy_from` exactly matches the selected meter. Identify estimates and their currency per m³. With cost off, the tile and breakdown show quantities and skip monetary reads.
- Expose the options in the editor and generator, reject dimension conflicts, mixed breakdowns and rates for the wrong commodity, and document both water and existing electricity configurations.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `camera-history-content` gains requirements for recorded water usage, period navigation, volume breakdowns and optional estimates.
- `card-behaviors` extends the compatible display-unit contract to water period cards and specifies explicit selection, validation and saved-card compatibility.

## Impact

The affected family is `custom:marao-energy-card` (`md_energy_period_card`), including its generated summary and popup renderer, `MaraoEnergyPeriodCard`. The implementation spans native card composition, Python generation, validation, the shared unit helpers, Recorder and Energy preferences reads, English and pt-PT labels, and the card guide.

The v0.44.0 electricity configuration remains valid as written. Omitted water settings stay absent. Saved configurations and generated tile/popup contracts require no migration, and existing electricity cards keep their `mdi:flash` fallback and configured icons. Compare serialized electricity configurations and generated tile/popup output byte for byte with the starting revision for identical inputs. Meter discovery, month-over-month comparisons and changes to other card families are outside scope.
