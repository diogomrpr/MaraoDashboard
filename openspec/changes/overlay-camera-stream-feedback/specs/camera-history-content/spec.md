## ADDED Requirements

### Requirement: Camera stream feedback overlays a stable picture

The Camera card SHALL layer stream information over the bottom of its media viewport. At the same card width, title and media source, showing, wrapping, updating or clearing that information SHALL preserve the card height, viewport bounds, picture position, scale and crop. This applies to inline cards, Camera cards in Marao-owned popups and the documentation camera preview.

#### Scenario: A label appears and clears

- **WHEN** a stream message appears over an existing frame or still image and later clears
- **THEN** a visible landmark outside the label stays at the same position throughout, and the picture continues to the bottom edge behind the label
- **AND** clearing the message reveals the covered pixels and leaves no footer gap
- **AND** healthy playback adds no persistent stream badge

#### Scenario: The label wraps on a narrow card

- **WHEN** a localized message spans multiple lines at 320 CSS pixels or with enlarged text
- **THEN** the overlay grows upward within the viewport, with readable contrast and internal scrolling if needed
- **AND** the surrounding layout and image framing stay fixed

#### Scenario: Feedback includes a recovery action

- **WHEN** the overlay offers Retry or Start live view
- **THEN** the existing action remains readable and at least 48 by 48 CSS pixels, and activating it invokes only that action once
- **AND** the exposed camera surface retains its configured tap action

#### Scenario: A documentation or editor preview shows a still

- **WHEN** an inert preview displays snapshot feedback or the documentation identifies its fictional image
- **THEN** the caption overlays the same full-size still and preserves its framing
- **AND** the preview retains its truthful status and starts no live session
