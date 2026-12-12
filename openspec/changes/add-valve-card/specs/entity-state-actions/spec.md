## ADDED Requirements

### Requirement: Directional valve confirmation

Open and Close on a Valve card SHALL each require the shared strict slide, with a localized direction and an accessible name including the target. Completion SHALL recheck the current target, connection, reported state and feature eligibility, then dispatch exactly once to the bound entity. An eligible Stop tap SHALL emit strong press feedback and dispatch once. Card taps, service overrides and alternate gestures SHALL NOT bypass directional confirmation.

#### Scenario: An eligible native direction completes

- **WHEN** a user starts on the measured handle, establishes horizontal intent before pointer capture and releases the enabled Open or Close slide with final horizontal travel in the shared completion range, including release above, below or beyond the right edge after horizontal intent
- **THEN** exactly one `valve.open_valve` or `valve.close_valve` respectively targets that valve's entity ID
- **AND** the slide emits strong haptics on engagement, once per newly crossed 10% boundary and once on valid completion

#### Scenario: A switch direction completes

- **WHEN** Open completes on an off switch valve or Close completes on an on switch valve
- **THEN** exactly one `switch.turn_on` or `switch.turn_off` respectively targets that switch's entity ID, without a toggle or a valve service

#### Scenario: A user stops a moving valve

- **WHEN** the user taps Stop while the connected native valve still reports `opening` or `closing` and STOP (8)
- **THEN** one `valve.stop_valve` call targets that valve and the header continues to reflect the reported motion until HA updates it

#### Scenario: The gesture or target ceases to qualify

- **WHEN** the user taps, starts outside the thumb, shows vertical intent before capture, releases short (including after reversing), loses the pointer, hides the page or leaves the popup, or the target, connection, state or required capability ceases to qualify before dispatch
- **THEN** the slide resets without a service call or completion haptic
- **AND** a stale Stop activation after motion or STOP is lost also sends no command

### Requirement: Authoritative valve command feedback

The initiating slide SHALL show the shared pending and sent feedback, suppress repeat activation while pending, and give acceptance feedback only on service success. Every valve command SHALL leave HA's reported state authoritative. Rejection SHALL surface a readable error, release the input guard and permit an explicit eligible retry without replaying the action.

#### Scenario: HA accepts a request before the device changes state

- **WHEN** the user completes Open, attempts to repeat it during pending feedback, and HA accepts the call while still reporting closed
- **THEN** the slide shows Sending followed by Request sent, exactly one call is made, and the header continues to show Closed

#### Scenario: HA rejects a completed Close slide

- **WHEN** the user completes Close and the service rejects the request while HA continues to report open
- **THEN** exactly one close service call targets the bound entity, the initiating card shows the readable error and the slide returns to rest without sent confirmation. The tile and header continue to reflect the reported Open state
- **AND** a rerender sends no duplicate or automatic retry and the next deliberate eligible slide can issue one new call

#### Scenario: A Stop request fails

- **WHEN** the user taps an eligible Stop and HA rejects the call while still reporting closing
- **THEN** the initiating control shows a readable error, the state remains Closing and HA receives exactly one `valve.stop_valve` for the bound entity, including after a rerender

#### Scenario: The target becomes unavailable during a request

- **WHEN** the target becomes unknown or unavailable while a direction request is pending and HA later accepts that request
- **THEN** neutral disabled presentation takes precedence, a late acknowledgement cannot re-enable the control or overwrite the reported state, and the original call is the only one sent

### Requirement: Valve gestures preserve Access action boundaries

The addition of a Valve direction SHALL preserve existing Access mode validation, opener allowlists, cancellation and dispatch, including on switches explicitly configured as Access. Access close/lock controls SHALL keep explicit tap, inline open-only covers SHALL keep their strict opener, and risky security actions SHALL keep the existing hold requirement.

#### Scenario: A lock and access cover use their existing controls

- **WHEN** the user taps or partially slides Unlock or an access-cover Open, completes the same opener, then activates an eligible Lock or Close tap
- **THEN** the incomplete actions send nothing, each completed opener sends its one `lock.unlock` or `cover.open_cover`, and the corresponding tap sends one `lock.lock` or `cover.close_cover`
- **AND** the close direction introduced for Valve cannot authorize a different service on an Access opener

#### Scenario: An open-only Access door is generated

- **WHEN** an Access cover supports only opening and its inline slide is completed
- **THEN** it sends one `cover.open_cover` to that door and offers neither a closing slide nor an unused popup

#### Scenario: An Access switch or security hold is configured

- **WHEN** a saved switch Access opener completes, or a configured security hold is released before 1.2 seconds
- **THEN** the opener issues only its allowed `switch.turn_on` and the incomplete hold dispatches nothing
