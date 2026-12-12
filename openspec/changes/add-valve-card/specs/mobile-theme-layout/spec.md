## MODIFIED Requirements

### Requirement: Access slider text reflows beside the thumb
Access labels SHALL retain scalable typography and wrap in the space beside the resting thumb without clipping, ellipsis, overlap or automatic shrinking. The track SHALL grow vertically for wrapped text while keeping the thumb centered beside the label block. Track and thumb SHALL retain visible dimensions of at least 48 by 48 CSS pixels and remain contained.

#### Scenario: Localized or enlarged text needs several lines
- **WHEN** a supported localized label wraps at 320px, a narrow column, landscape, 200% text, 200% browser zoom or bold plus 200% text
- **THEN** the complete label wraps beside the thumb and the track grows enough to contain both
- **AND** neither text nor thumb overlaps the other at rest, extends outside the track or creates horizontal page overflow

#### Scenario: A user begins and cancels a slide
- **WHEN** a supported touch gesture starts from the visibly centered thumb and then cancels or completes
- **THEN** the layout does not switch to stacked rows or jump during the gesture
- **AND** the existing strict horizontal-intent, completion, cancellation, single-dispatch and haptic contracts remain unchanged

#### Scenario: Half-width Access and Valve slides are at rest

- **WHEN** a two-column mobile layout renders the narrow Unlock and Open Access examples or a Valve Open or Close slide at the same width
- **THEN** the left edge of each visible line of text lies strictly to the right of the resting thumb’s right edge, and the complete text block is vertically centered beside it
- **AND** the same reserved space applies after reset and when the direction is disabled
