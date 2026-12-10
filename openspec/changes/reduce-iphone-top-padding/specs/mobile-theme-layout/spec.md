# Spec Delta

## MODIFIED Requirements

### Requirement: Dynamic iPhone safe-area clearance
Top and side clearance SHALL track current host/app or browser safe areas across devices and orientations without a model constant, user setting or duplicate host clearance. In fullscreen iPhone Companion portrait with a positive effective top inset, view padding-top SHALL equal that inset and leading Sections and Masonry card margin-top and container padding-top SHALL be 0px. Other content spacing SHALL be preserved.

#### Scenario: App inset differs from the browser inset
- **WHEN** the Home Assistant iPhone app provides a positive top safe-area inset while the browser environment reports zero
- **THEN** the first dashboard content stays below the app-reported unsafe region
- **AND** the behavior works without a development-only inset override

#### Scenario: Different iPhone cutout sizes
- **WHEN** the current top safe-area value changes between two different positive sizes
- **THEN** in fullscreen iPhone Companion portrait the active `#view` computed `padding-top` equals each new effective inset in CSS pixels

#### Scenario: Rotation moves the unsafe region
- **WHEN** an iPhone rotates from portrait to landscape and reports nonzero left or right insets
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
- **WHEN** a fullscreen Sections or Masonry view is at its initial scroll position in iPhone Companion portrait with a positive effective top inset
- **THEN** the active `#view` has computed `padding-top` equal to exactly that inset, the first visible card's computed `margin-top` is `0px`, and its layout container's computed `padding-top` is `0px` in either layout
- **AND** if the card is the first page content, its top edge meets the lower safe-area boundary with a 0px gap on both main and secondary pages
- **AND** when a shortcut row or authored header precedes the cards, the first card follows that content in normal flow
- **AND** subsequent card margins and inter-card gaps retain their existing values

#### Scenario: The effective top inset is zero
- **WHEN** the local top inset resolves to zero, including on desktop, iPad, a non-notch phone or a host that explicitly supplies zero over a positive fallback
- **THEN** the view, container and first card keep exactly their pre-change top spacing for the same shortcut visibility, regardless of the side insets
- **AND** the shortcut row is absent by default on every device

#### Scenario: Landscape and overlay geometry
- **WHEN** a qualifying page rotates to landscape with the shortcut configuration unchanged
- **THEN** the view padding, container padding and first-card margin follow the existing landscape layout
- **AND** in either orientation the floating navbar retains its existing bottom offset and an open popup retains its existing bounds, internal safe-area padding and position above the navbar
