# Design

## Context

At the reviewed starting commit `47876e5`, the public `custom:marao-energy-card` composes the existing `md_energy_period_card` template into a `custom:marao-energy-period-card` renderer for the tile and sheet. That renderer already handles cumulative counters, Recorder statistics, period navigation and contributor history. The v0.44.0 card guide documents the public `entity_id` and `variables` shape. The renderer also accepts `entity` and existing flattened options. Both paths matter.

## Goals and scope

Extend only the Energy period family. Reuse its popup, calendar boundaries, buckets, focus behavior, chart layout and theme. The meter and contributors are explicit read-only bindings. Energy preferences supply tariff information only. Month-over-month comparison, flow-rate sensors, automatic water source selection and device actions are outside scope.

## Options considered

| Option | Decision |
| --- | --- |
| Reuse today's card configuration unchanged and add only volume factors to the formatter | Smallest edit. It leaves the Recorder request, contributor rows and tariff denominator in kWh and gives authors no water price override. |
| Extend the existing card with commodity detection and two optional keys | Selected. One period calculation serves both commodities while each retains its own unit, cost and validation rules. |
| Introduce a separate water card that delegates to the period renderer | Rejected. It adds a second picker entry and public configuration surface for the same interaction and conflicts with the approved same-card choice. |

## Decisions

### Configuration and validation

Use the proposed public names `variables.commodity` (`energy` or `water`) and `variables.cost_per_m3` (finite number ≥ 0). Omit the commodity in Auto mode. Reuse `period`, `display_unit`, `display_precision`, `calculate_cost` and ordered `sub_entities`. Pass explicitly supplied options through to both generated surfaces using the existing flattened renderer shape. Do not materialize inferred choices in saved JSON.

Resolve explicit commodity first, then detect water from `device_class: water` or m³, L, gal, ft³ or CCF. Otherwise use the existing electricity behavior, including legacy monetary cards. The override chooses the validator even when the class suggests a different commodity. For a water-class meter reporting kWh, Auto fails the water-unit check and an explicit energy choice accepts kWh. Conversely, an L meter fails explicit energy validation. Water requires a cumulative volume source. Reject flow rates such as L/min. Match parent and contributor dimensions in both directions. Report the contributor ID, observed unit and expected commodity on mixed lists. Reject `cost_per_kwh` on water and `cost_per_m3` on electricity, even at zero or with cost off. Validate known errors before saving or replacing generated output. Treat `cost_entity` separately as monetary. Defer metadata-dependent validation when HA metadata is absent at setup. Preserve the binding, show the corresponding neutral state and revalidate on arrival before computing totals. Unknown or unsupported units cannot establish a volume conversion.

Update the period entry in `marao-catalog.json`, Python field definitions in `editor.py`, option validation in `page_model.py` and metadata checks in `generator.py`. Mirror the same contract in `frontend_src/editor-model.js`, the native card editor's option list, the unit selector in `card-form-tools.js` and the selected-entity eligibility check in `native-cards.js`. Carry options through Python generation, `card-composition.js` and managed popup configuration. Rebuild derived schemas and frontend assets from their owning sources. Keep the energy/power unit choices of other card families scoped as today.

### Quantities, statistics and history

Give the existing conversion helpers in `MaraoCards.js` access to a volume dimension for period cards. Use m³ as the common calculation unit with the same factors for Recorder presentation, raw counters, contributors and tariff denominators. One m³ is 1000 L, one US liquid gal is 3.785411784 L, one ft³ is 28.316846592 L and one CCF is 100 ft³. Resolve the display unit once per card from the explicit m³/L choice or the main meter's source unit. Use that unit for totals, selected bars, axes and all contributor quantities. Apply precision at formatting time. In cost mode keep currency on monetary values and the volume unit on quantity readouts. [HA volume converter](https://github.com/home-assistant/core/blob/dev/homeassistant/util/unit_conversion.py)

In `MaraoRuntime.js`, request `recorder/statistics_during_period` with `types: ['change']` and `units: {volume: 'm³'}` for water. Carry that requested unit with converted volume series, even when the sensor and its stored statistics use L. Dedicated monetary series keep their own currency. For raw counter-history fallback, convert each sample from its recorded unit before subtracting readings. Preserve the existing electricity request and interpretation. Use the same conversion for the tile, full period, selected day and prefetch. Invalidate incompatible series and discard late responses when the meter, commodity or statistics unit changes. A display-unit or precision edit only reformats retained values and preserves the selected period. Keep measured zero, gaps, approximate partial totals, empty results and request failures distinct.

### Opt-in water pricing

Gate water price requests, monetary series reads, rows, placeholders, error messages and tariff notes on `calculate_cost`. Today a configured electricity breakdown can request prices and show contributor costs independently of that switch. Retain that electricity branch.

For water estimates, multiply unrounded period volume in m³ by the normalized price. An explicit `cost_per_m3`, including zero, takes precedence. Otherwise use the existing `energy/get_prefs` call and match `energy_sources` entries of `type: 'water'` by `stat_energy_from` against the user's selected meter. Support the applicable entry's `number_energy_price` and `entity_energy_price`. HA interprets a fixed water price using its configured unit system (m³ for metric, gallons for US customary). Normalize that denominator, or the price entity’s volume denominator, to m³. A price entity must already use the configured HA currency. Keep an unusable or ambiguous price visibly unavailable. Never borrow a grid tariff. A configured contributor cost sensor supplies that contributor's recorded monetary amount through the existing priority rules. [HA water preference fields](https://github.com/home-assistant/core/blob/dev/homeassistant/components/energy/data.py) and [HA water price interpretation](https://github.com/home-assistant/core/blob/dev/homeassistant/components/energy/sensor.py)

### Presentation, documentation and examples

Pass a water quantity label and cost visibility to the existing detail chart and `MaraoHistoryLayout.js` legend. The legend currently creates both Energy and Cost cells even for missing amounts. Quantity-only water rows need a localized volume label and no cost cell, including accessible text. Keep the existing geometry and theme tokens. Add English and pt-PT runtime and editor strings, including price errors and currency/m³ rate labels. Default water icon fallbacks to `mdi:water` in composition, Python generation and popup headers. Retain the electricity fallback `mdi:flash` and give configured icons precedence for both commodities.

Update `docs/src/content/docs/cards/energy-period.mdx` with a copyable water configuration, the unit rules and cost precedence. Use fictional meters in the existing Energy examples for a representative day/month case. Limit any gallery or realistic-page fixture change to what is needed to demonstrate the feature.

## Overlap with open changes

| Open change | Requirement ownership and integration order |
| --- | --- |
| `improve-energy-popups` | Its history additions **Energy interval consumption bars**, **Configured energy contributors**, **Explicit estimated energy costs** and **Nearby energy periods load in the background** already appear under those names in the baseline. Its **Content-driven popup height with top clearance** and **Energy contributor and price editing** do too. Reconcile these additions with the baseline first. Reuse the sheet, ordered rows, cache and editor price controls. Water adds its own quantity and opt-in cost requirements, preserving electricity’s contributor costs. |
| `calculate-energy-period-totals` | Its history delta modifies **Timeline and energy period semantics**, **Consistent energy history presentation** and **Explicit estimated energy costs**, and adds **Cumulative energy period totals**. Apply its full updated cost text after the popup reconciliation so the older popup addition cannot erase its lifetime-counter scenario. Build water on those recorded totals, including resets, partial coverage and tile refresh. The water history delta adds separate requirements and never replaces those four blocks. |
| `collapse-energy-breakdown-entries` | Its visual-builder additions are **Collapsed energy contributor groups**, **Energy contributor disclosure continuity**, **Independent energy contributor header actions**, **Presentation-only energy contributor disclosure** and **Mobile energy contributor disclosure**. Reuse those rows when broadening sensor eligibility. Water adds validation under card-behaviors, so the spec deltas can land independently. If editor edits overlap, integrate the disclosure UI first and validate every row, including collapsed ones, without persisting disclosure state. |

**Compatible energy display units** in card-behaviors is this change’s only baseline replacement. It retains the full power, energy and monetary contract and all three existing scenarios. None of the three open changes modifies that requirement.

## Risks and compatibility

- **Unit provenance.** A Recorder change of 0.45 m³ represents 450 L. Interpreting it as a raw litre reading loses a factor of 1000. Assert the requested dimension, actual bar and rendered total together.
- **Saved electricity behavior.** Use v0.44.0 configurations and fixed inputs from the starting revision as independent expectations. Compare serialized source, generated tile/popup bytes, electricity request payloads and rendered values, including the grid fallback and contributor cost rows. Preserve both entity spellings, omitted settings, empty lists, unknown keys, custom icons, the `mdi:flash` fallback and popup assignments. Scope byte comparisons to the same serializer, configuration and inputs on both revisions.
- **Migration and deployment.** The added fields are optional. No format, config-entry or package-data migration, backfill, preference write or history rewrite is required. Do not write inferred choices into saved JSON/YAML, change component keys or rewrite raw cards, protected YAML or archived history. Validation failures retain existing source and generated output. Installation during implementation uses the existing disposable deployment and recovery workflow with safe fixtures.

## Open Questions

- If the selected meter has no exact match and HA has exactly one *different* water source with a tariff, may the card borrow its price, as the electricity fallback permits, or must the user enter `cost_per_m3`? The exact-match, multiple-match and explicit-price cases are specified. The meter binding stays explicit in either case.
