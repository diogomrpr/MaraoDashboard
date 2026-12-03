## MODIFIED Requirements

### Requirement: Concise card availability presentation
Individual availability cues SHALL visibly identify the affected entity or device and the localized availability reason. Complete loss SHALL retain its neutral priority and disabled entity actions. Partially usable Entity Group and legacy summary tiles SHALL keep normal usable counts and palettes, with individual failures in the member sheet. Room-light availability SHALL retain its neutral treatment and complete-list action guards.

#### Scenario: A group member goes unavailable
- **WHEN** at least one configured member remains usable
- **THEN** the aggregate tile keeps its normal usable count and palette
- **AND** the member sheet identifies the unavailable member and reason, and unsafe aggregate actions stay disabled

#### Scenario: An individual target has a long name
- **WHEN** an entity or its actual auxiliary target is unavailable
- **THEN** the card visibly identifies the affected source and its localized status, and tapping the name opens details with the full name and reason
- **AND** unavailable target actions stay disabled

#### Scenario: Retained errors coexist with complete loss
- **WHEN** an individual card loses its entity after an action or content error
- **THEN** its neutral cue identifies the source and current availability problem
- **AND** recovery can show the retained error until cleared under existing retry or configuration rules

#### Scenario: Additional concise card availability presentation contracts
- **WHEN** a card or summary reports an availability problem
- **THEN** it preserves action guards, member-sheet statuses, availability distinctions and operational errors while usable

## ADDED Requirements

### Requirement: Attribution of reported card problems
Every Marao-owned surface that displays a source-specific fault, warning, action failure or content error SHALL visibly identify the responsible entity or device. It SHALL use the actual affected target and keep each reason associated with its source in details.

#### Scenario: An auxiliary entity causes a fault
- **WHEN** a dishwasher refill sensor raises a warning or a service targeting another device fails
- **THEN** the card identifies the sensor or service target that caused the problem
- **AND** details identify each affected source and its reason when several faults coexist

#### Scenario: A friendly name is missing
- **WHEN** the affected entity has no reported name
- **THEN** the card uses an available registry or device name and falls back to the known source ID

#### Scenario: Home Assistant disconnects
- **WHEN** a connection-wide outage prevents state updates
- **THEN** the existing disconnected treatment and native connection warning apply, device actions are guarded, and no integration reload is offered

### Requirement: Reconnect from a named error card
The full error card and its details SHALL offer a localized Reconnect action when a connected administrator can reload a single owning configuration entry for the selected source. Its accessible name SHALL identify the source of a direct reload. The button SHALL show localized progress, confirmation or rejection inside the control. Recovery SHALL occur only on explicit activation.

#### Scenario: A registered entity or device has one owning entry
- **WHEN** the user taps Reconnect on a full error card with one eligible source
- **THEN** the card dispatches exactly one reload for its resolved entry directly, including when the entity’s state is unavailable
- **AND** the button shows progress and repeated taps from the card or details cannot duplicate the pending request

#### Scenario: Several sources have faults
- **WHEN** the user taps Reconnect on a card with several affected sources
- **THEN** the details sheet offers named buttons for eligible sources
- **AND** only tapping a source’s button requests its reload and displays its outcome

#### Scenario: Reload is unavailable
- **WHEN** permissions, connection, service availability or unambiguous registry ownership is missing or changes before dispatch
- **THEN** details remain readable and no reload is dispatched

#### Scenario: Home Assistant accepts the reload
- **WHEN** the request succeeds from the card or from details
- **THEN** the button used to reconnect shows the localized “Integration reload requested” caption inside it for two seconds, then restores its action label
- **AND** the card continues to show the fault until the reported state changes

#### Scenario: Home Assistant rejects the reload
- **WHEN** a reload request fails
- **THEN** the same button displays the reported failure and permits a deliberate retry while the source remains eligible
