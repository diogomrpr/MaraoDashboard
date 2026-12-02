## ADDED Requirements

### Requirement: Named card faults preserve the healthy footprint
At equal available width, text size and configuration, a Marao dashboard or popup card SHALL retain its healthy layout dimensions when it displays a source-specific fault. The full error template SHALL use the card surface for the prominent device or entity name, the localized reason beneath it and the eligible Reconnect action. The layout SHALL reflow for available space and keep full names and reasons available in details.

#### Scenario: A full error card offers Reconnect
- **WHEN** the card has room for the standard layout
- **THEN** the device icon and prominent source name identify the fault, its reason appears directly below the name, and a rounded Reconnect button spans the available width at the bottom
- **AND** the name opens details independently of Reconnect

#### Scenario: Reconnect feedback fits the card
- **WHEN** the button shows progress or confirms a reload
- **THEN** its caption changes in place and the card retains its dimensions without adding a status row below the button
- **AND** even a compact card with an icon-only resting action shows the feedback text inside the button and preserves a touch target of at least 48 by 48 CSS pixels

#### Scenario: A dishwasher faults in a known operating layout
- **WHEN** the same card transitions from running to error or unavailable at a fixed width
- **THEN** its width and height match the last healthy running card, including the space occupied by configured cycle readings
- **AND** a fault following a healthy idle state preserves the compact idle footprint

#### Scenario: A card first renders with a missing source
- **WHEN** the card has no prior healthy layout for its current source
- **THEN** its configured placeholder provides a normal card footprint without presenting fabricated readings
- **AND** opening full fault details leaves the underlying card dimensions unchanged
