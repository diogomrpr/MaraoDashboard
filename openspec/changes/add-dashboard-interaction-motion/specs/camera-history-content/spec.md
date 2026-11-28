## ADDED Requirements

### Requirement: Direct chart inspection

Interactive numeric, power and energy details SHALL support tap and single-pointer horizontal scrubbing. The visual readout SHALL describe actual available samples or the selected recorded interval. Compact sparklines retain their existing opener. Interactive detail plots SHALL include a localized gesture hint.

#### Scenario: Preview and commit a selection

- **WHEN** an active pointer travels at least 10 CSS pixels with predominant horizontal intent
- **THEN** its guide and readout track the local data without committing a selection, sending haptics or querying dependent details during the drag
- **AND** release commits once with one haptic and at most one dependent selection update

#### Scenario: Scroll, pinch or cancel

- **WHEN** a user scrolls vertically, starts a pinch or cancels inspection on a chart or state timeline
- **THEN** the native interaction proceeds and the prior committed selection is preserved
- **AND** Reduced Motion retains direct inspection, readable timestamps and visible data gaps
