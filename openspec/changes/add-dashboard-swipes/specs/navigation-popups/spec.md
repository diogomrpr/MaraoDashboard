## ADDED Requirements

### Requirement: Adjacent page swipe
The navbar SHALL accept a single-finger horizontal swipe to the next or previous configured page in the same dashboard, including overflow destinations. The sequence SHALL exclude disabled entries, duplicate page URLs, popup links and the automatic current-room shortcut.

#### Scenario: Swipe left across the navbar
- **WHEN** a user completes a deliberate leftward swipe on the bar
- **THEN** the next eligible page opens once and its current indicator updates
- **AND** a rightward swipe returns to the prior page in the sequence

#### Scenario: No destination or competing interaction
- **WHEN** the swipe reaches an end, starts off the configured page sequence, is cancelled, or a modal, menu or editor owns the interaction
- **THEN** it leaves navigation and history in place

### Requirement: Pull down to close a sheet
Detail and maintenance sheets SHALL show a grip on the header and follow a downward touch drag there. A completed drag SHALL use the same dismissal and focus lifecycle as Close.

#### Scenario: Short drag or content scroll
- **WHEN** a short header drag is released, a gesture is cancelled, or the user scrolls inside the content
- **THEN** the sheet stays open and returns to its resting position

#### Scenario: Dismiss drill-in details
- **WHEN** the user completes a downward drag on the detail header
- **THEN** the sheet closes once and restores background interaction as with Close
