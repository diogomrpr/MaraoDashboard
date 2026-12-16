## MODIFIED Requirements

### Requirement: Climate mode and target controls
Climate SHALL separate reported temperature/activity, requested mode and numeric target, using a degree symbol for measured temperature, unitless targets and mode-aware colors. Controls SHALL honor graph/mode/setpoint options. Multiple modes SHALL open enabled climate details; single-mode activation SHALL retain direct on behavior. Requests SHALL appear by the next frame and remain pending until reconciled, without inventing reported measurements or activity.

#### Scenario: A multi-mode climate card is activated
- **WHEN** an available climate entity exposes multiple supported modes and its built-in popup is enabled
- **THEN** default card activation opens its climate details with a single current-mode button that opens the supported choices
- **AND** no device command is dispatched merely by opening the details

#### Scenario: A temperature or mode change has delayed confirmation
- **WHEN** a usable thermostat receives an accepted target or supported HVAC mode request
- **THEN** the requested value or mode appears immediately with localized pending feedback
- **AND** measured temperature and actual heating/cooling activity are not fabricated

#### Scenario: A single-mode thermostat is turned on
- **WHEN** its available default direct action requests its supported mode
- **THEN** the requested mode has the same immediate feedback and reconciliation as a mode-sheet button

#### Scenario: A thermostat is turned off before its report arrives
- **WHEN** an available thermostat receives an explicit supported off-mode request
- **THEN** its requested mode, label and mode-selection treatment display off immediately with pending feedback
- **AND** reported temperature and actual equipment activity remain unchanged until Home Assistant updates them

#### Scenario: A thermostat switches between supported modes
- **WHEN** an available thermostat receives a request for another supported HVAC mode
- **THEN** its requested mode, label and mode-selection treatment update immediately with pending feedback
- **AND** the control does not wait for service acknowledgement or entity confirmation

#### Scenario: The target arrows are activated
- **WHEN** an available supported target is adjusted from the card or its details
- **THEN** one completed activation changes it by the entity-supported step within its bounds, using the latest shared request
- **AND** the activation does not also open a popup or trigger a card-level action

#### Scenario: The thermostat uses a temperature range
- **WHEN** supported range targets are shown or adjusted
- **THEN** both targets and their existing mode-specific adjustment semantics remain available in the card and details
- **AND** an incomplete or unsupported range does not dispatch an invented scalar target

### Requirement: Optional climate popup configuration
Climate settings SHALL expose `variables.enable_popup` as a boolean. Omission SHALL mean enabled. False SHALL suppress built-in climate popup generation and default popup activation while retaining the target selector. One current-mode button SHALL then appear on the card unless explicitly hidden. Authored actions, saved popup references and custom layouts SHALL remain preserved; this toggle SHALL govern built-in behavior rather than rewriting explicit actions.

#### Scenario: An older card omits the new options
- **WHEN** a supported saved climate card has no popup toggle or humidity selection
- **THEN** its existing automatic popup availability, single-mode direct behavior and explicit actions remain available under the new presentation
- **AND** no source rewrite or humidity slot is required

#### Scenario: The built-in popup is disabled
- **WHEN** `variables.enable_popup` is false
- **THEN** no automatic climate sheet is created or opened by default activation
- **AND** the card retains its target selector and one button that opens the mode chooser directly, except where `show_mode_buttons` is explicitly false
- **AND** no generic more-info fallback substitutes for the disabled built-in sheet

#### Scenario: A popup is re-enabled
- **WHEN** the popup toggle changes from false to true
- **THEN** the prior custom popup reference and authored layout are available again without reseeding or deleting them
- **AND** inline mode controls return to their compact popup-enabled placement

#### Scenario: Invalid settings are submitted
- **WHEN** a supplied popup toggle is not a boolean or a nonempty humidity selection is not a sensor entity ID
- **THEN** editing and generation reject the invalid value with a localized error rather than silently replacing it
- **AND** the saved source remains unchanged on failure

### Requirement: Climate details composition
Built-in Climate details SHALL use one surface in the thermostat’s mode color across the header, body and open pickers. The header SHALL show the thermostat name beside Close. The temperature, optional humidity, reported activity and right-hand target selector SHALL retain the same values, bounds and availability as on the card. Authored popup layouts SHALL retain their saved contents and order.

#### Scenario: Built-in climate details open
- **WHEN** a user opens built-in Climate details, including from a group member
- **THEN** the thermostat name appears once, vertically centered beside Close, and can wrap
- **AND** the measured temperature with a degree symbol sits directly below on the same left edge, with the controls aligned to the same 16px inset
- **AND** Close and the scalar target, range target or missing-reading switch share a vertical centerline
- **AND** readings and controls sit directly on the sheet without an inner border or shadow
- **AND** the header and body follow mode changes, Off, manual output and availability using the card’s existing palette
- **AND** the card and popup share pending settings for the thermostat, and the popup retains modal focus, internal scrolling and Close

#### Scenario: A temperature reading is missing
- **WHEN** the thermostat uses the missing-temperature fallback
- **THEN** the sheet shows `--` in the same reading position and the existing power switch in the selector’s position
- **AND** manual output confirmation, action guards and recovery continue to follow the fallback contract

#### Scenario: Built-in details open with countdowns enabled
- **WHEN** the thermostat offers mode and target control and `variables.enable_timers` is true
- **THEN** the current mode sits above a row containing On timer followed by Off timer
- **AND** the body takes the height of its tallest column and can reflow for narrow containers or enlarged text
- **AND** both timer buttons have equal widths, matching heights and a 6px horizontal gap
- **AND** the temperature selector sits to the right, centered beneath Close, and its bottom edge aligns with the bottom edges of both timer buttons
- **AND** play and stop timer icons identify the two actions, with their labels or remaining time inside their buttons

#### Scenario: Countdowns are disabled or omitted
- **WHEN** the thermostat offers mode and target control and countdowns are disabled or omitted
- **THEN** when two columns fit, the reading and activity sit above the mode button on the left and the temperature selector starts beside the reading on the right
- **AND** the body takes the height of the taller column and can grow for humidity, pending feedback or wrapped text

#### Scenario: Existing custom popup content is used
- **WHEN** the card opens an authored sheet or an edited popup layout
- **THEN** its content, ownership, order and references are preserved when opened or previewed

## ADDED Requirements

### Requirement: Shared Climate mode chooser
The Climate mode selector SHALL show one button with the current mode’s icon and localized name. Both entry points SHALL use a themed, two-column chooser containing each supported mode in reported order, with an icon and visible localized label. The selected tile SHALL have a highlighted background, an accessible selected state and no checkmark.

#### Scenario: The mode button is tapped inside thermostat details
- **WHEN** the user taps the current-mode button
- **THEN** the chooser expands from that button to fill the existing popup below its header, opening immediately with reduced motion
- **AND** the header aligns Back and Close beside the picker title
- **AND** Back or Escape restores focus to the button, while Close dismisses the thermostat

#### Scenario: The mode button is tapped directly on the card
- **WHEN** built-in thermostat details are disabled and the inline selector is enabled
- **THEN** tapping the current-mode button opens the chooser directly as a Mode modal with Close
- **AND** dismissal returns to the card without a thermostat details step or a mode request
- **AND** setting `variables.show_mode_buttons` to false hides the inline trigger

#### Scenario: A mode is selected
- **WHEN** the user chooses a different supported mode on an available thermostat
- **THEN** exactly one mode change is requested, the chooser closes, and the originating button reflects the requested icon and label through the existing pending-state rules
- **AND** choosing the current mode simply returns to the originating view
- **AND** unavailable, disconnected or no-longer-supported choices cannot dispatch a request

### Requirement: Independent Climate countdowns
Climate details SHALL offer optional On timer and Off timer countdowns backed by distinct Home Assistant timer helpers. Each helper SHALL be started or cancelled independently and its button SHALL reflect its reported state.

#### Scenario: An idle timer is tapped
- **WHEN** the user taps either idle timer
- **THEN** the picker grows from that button’s rounded bounds through a curved taper, widening along the upper edge first and settling flush with the popup body below its header
- **AND** when a wrapped title moves the header over a scrolled timer, the full outline starts at the button’s original screen position and its upper edge lifts before settling below the taller header
- **AND** the originating button stays hidden in its layout slot while the picker is open, including after a state update replaces the button
- **AND** the wheels retain their final geometry throughout, and reduced motion opens the picker immediately
- **AND** the header shows Back on the left, the selected timer’s name and Close on the right, with both buttons aligned
- **AND** in managed Climate details the duration picker uses the thermostat’s mode-colored sheet and the same scrollable body, preserving the authored card layout
- **AND** Back and Close retain readable contrast on the duration picker’s mode-colored header, including in the dark theme
- **AND** opening focuses Hours without scrolling or dispatching a service, and routine state updates preserve the draft and focus without replaying the entrance
- **AND** each timer initially offers 30 minutes and remembers its own last confirmed duration while details remain open

#### Scenario: A managed Climate detail overrides the opener’s countdown setting
- **WHEN** a managed layout enables countdowns on the matching thermostat detail while the opener disables them
- **THEN** opening a timer applies the mode-colored sheet and grows the scrollable picker body within the sheet’s configured maximum height
- **AND** the managed thermostat and its Mode chooser retain their usual sheet and header styling regardless of either countdown setting

#### Scenario: A duration is confirmed
- **WHEN** the user chooses a positive duration and taps Start timer
- **THEN** exactly one start request goes immediately to that timer helper with the duration in seconds
- **AND** the picker contracts into the originating timer button
- **AND** a zero duration cannot be started

#### Scenario: A draft is dismissed
- **WHEN** the user presses Back or Escape before confirming
- **THEN** the draft is discarded without starting either helper and the picker contracts from its visible shape into the originating timer button
- **AND** focus returns to that button when usable or to Close otherwise
- **AND** reduced motion returns immediately
- **AND** Close discards the draft and dismisses the entire thermostat popup
- **AND** if the thermostat begins its exit during the picker transition, the currently visible picker frame remains fixed and its controls become inert
- **AND** the underlying popup content stays inert until exit completes or is cancelled, even if the Climate card is removed first
- **AND** dismissal, removal or loss of the idle timer control cancels any in-progress picker transition

#### Scenario: A countdown is active or paused
- **WHEN** a helper reports a running or paused countdown
- **THEN** its button shows a timer icon and remaining time in place of its idle label
- **AND** tapping it immediately requests cancellation of only that helper, without opening a picker or adding a status label below the controls

#### Scenario: The popup closes during a countdown
- **WHEN** the user closes thermostat details while a helper is counting down
- **THEN** Home Assistant continues the countdown and the helper’s configured finished-event automation performs the corresponding power action
- **AND** reopening details displays the helper’s reported state

## REMOVED Requirements

### Requirement: Icon-only climate mode choices
**Reason**: The single current-mode button opens a chooser with visible icons and labels.
**Migration**: Keep existing `show_mode_buttons` values. True or omitted shows the inline trigger when built-in details are disabled. False hides it.
