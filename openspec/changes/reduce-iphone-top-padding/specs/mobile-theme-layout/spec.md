# Spec Delta

## MODIFIED Requirements

### Requirement: Dynamic iPhone safe-area clearance
Top and side clearance SHALL track current insets across devices and orientations without a model constant, user setting or duplicate host clearance. In active fullscreen Marao views, a positive effective top inset SHALL set view padding-top to that inset and leading Sections and Masonry card margin-top and container padding-top to 0px. At zero inset, existing top spacing SHALL be preserved. Other content spacing SHALL be preserved.

#### Scenario: Resolve the active view's effective top inset
- **WHEN** more than one source supplies a top inset
- **THEN** the local Marao override takes precedence, followed by inherited HA `--safe-area-inset-top` / `--app-safe-area-inset-top`, then `env(safe-area-inset-top, 0px)`
- **AND** an explicit zero from a higher-priority source wins over a positive fallback

#### Scenario: App inset differs from the browser inset
- **WHEN** the Home Assistant iPhone app provides a positive top safe-area inset while the browser environment reports zero
- **THEN** the first dashboard content stays below the app-reported unsafe region
- **AND** the behavior works without a development-only inset override

#### Scenario: Different iPhone cutout sizes
- **WHEN** the current top safe-area value changes between two different positive sizes
- **THEN** in the active fullscreen Marao view the `#view` computed `padding-top` equals each new effective inset in CSS pixels

#### Scenario: Rotation moves the unsafe region
- **WHEN** an iPhone rotates from portrait to landscape and reports a zero effective top inset and nonzero left or right insets
- **THEN** dashboard content stays within the updated side boundaries and obsolete portrait clearance is removed
- **AND** usable width and essential text reflow are retained

#### Scenario: Browser supplies the safe area
- **WHEN** no host/app inset is available and the browser reports a nonzero safe area
- **THEN** the dashboard uses that browser value for clearance

#### Scenario: Host already reserves the unsafe region
- **WHEN** the host positions the dashboard within the safe area before Marao applies its layout
- **THEN** Marao retains the existing safe content position without adding a second notch-height gap

#### Scenario: No unsafe region
- **WHEN** an iPhone or supported Android layout has zero effective top and side insets
- **THEN** Marao adds no notch-specific top or side gap
- **AND** the view's ordinary top padding, its layout container's top padding and the first card's top margin keep their pre-change values for the same shortcut visibility
- **AND** touch targets and scrolling remain usable

#### Scenario: Positive top inset in Sections and Masonry
- **WHEN** a fullscreen Sections or Masonry view is at its initial scroll position with a positive effective top inset on any device
- **THEN** the active `#view` has computed `padding-top` equal to exactly that inset, the first visible card's computed `margin-top` is `0px`, and its layout container's computed `padding-top` is `0px` in either layout
- **AND** if the card is the first page content, its top edge meets the lower safe-area boundary with a 0px gap on both main and secondary pages
- **AND** when a shortcut row or authored header precedes the cards, the first card follows that content in normal flow
- **AND** subsequent card margins and inter-card gaps retain their existing values

#### Scenario: Edit/refresh action row is shown with a positive top inset
- **WHEN** a fullscreen Sections or Masonry view, on any page and any notched device, has a positive effective top inset and the edit/refresh action row (the shortcut row) is enabled, and the view has no authored view header, badges or sidebar
- **THEN** the top edge of each visible edit/refresh button (the button element's `getBoundingClientRect().top`, excluding any shadow) SHALL sit at the lower safe-area boundary with a 0px gap, the same Y the first visible card's top edge has when the row is disabled
- **AND** there SHALL be no empty band between the safe-area boundary and the visible buttons: the row SHALL NOT receive the view's old top padding, and no row minimum height, vertical centring or button margin SHALL push the buttons below that boundary
- **AND** the vertical gap between the action row's bottom edge and the first visible card or occupied section SHALL equal the dashboard's ordinary card/section gap for that layout (not 0px and not the pre-change top padding)
- **AND** both supported Sections markups SHALL follow the same rule
- **AND** with the action row disabled the layout SHALL be unchanged from the "Positive top inset in Sections and Masonry" scenario

#### Scenario: Empty sections precede the first occupied section
- **WHEN** flush layout is active in a fullscreen Marao Sections view (effective top inset > 0) and one or more sections before the first occupied section have no visible card or badge and no authored background
- **THEN** those empty sections SHALL collapse and SHALL leave no gap
- **AND** the first occupied section SHALL have 0px of leading spacing and later gaps SHALL retain their ordinary values

#### Scenario: An authored background is the first visible item
- **WHEN** flush layout is active in a Sections view and the first visible section has an authored, visible background but no visible card or badge
- **THEN** that section SHALL count as occupied and its background SHALL remain visible as the first section item

#### Scenario: Hidden sections and cards precede visible content
- **WHEN** flush layout is active in a Sections view containing hidden sections or hidden cards
- **THEN** Marao SHALL ignore hidden sections and hidden cards when finding the first occupied section

#### Scenario: Collapsed sections return when flush layout ends
- **WHEN** the effective top inset drops to zero, the user leaves Marao, or the user enters edit mode after flush layout has collapsed leading empty sections in a Sections view
- **THEN** those sections SHALL be visible again and Marao SHALL remove all flush-layout markers from the view and its contents

#### Scenario: Both supported Sections markups follow the same rules
- **WHEN** flush layout is active in a Sections view on a supported Home Assistant frontend from `20251203.0` onward, with `hui-section` directly inside `.section` or wrapped in `.section-container`
- **THEN** both markups SHALL follow the same occupancy, leading-spacing and restoration rules

#### Scenario: The effective top inset is zero
- **WHEN** the local top inset resolves to zero, including on desktop, iPad, a non-notch phone or a host that explicitly supplies zero over a positive fallback
- **THEN** the view, container and first card keep exactly their pre-change top spacing for the same shortcut visibility, regardless of the side insets
- **AND** the shortcut row is absent by default on every device

#### Scenario: Landscape and overlay geometry
- **WHEN** a qualifying page rotates to landscape and the effective top inset becomes zero with the shortcut configuration unchanged
- **THEN** the view padding, container padding and first-card margin follow the existing landscape layout
- **AND** in either orientation the floating navbar retains its existing bottom offset and an open popup retains its existing bounds, internal safe-area padding and position above the navbar
