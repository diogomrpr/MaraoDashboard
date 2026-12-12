## ADDED Requirements

### Requirement: Valve summary and popup state

A Valve card SHALL present the bound entity's reported state on the tile and in one live popup header with its name, localized state and state icon. Tapping the available tile SHALL open its popup without sending a device command. The popup SHALL show the target name, state text and icon together in the header, with each available control in its own row below it. State and control labels SHALL be visible and localized in English and European Portuguese.

#### Scenario: Opening the card shows details

- **WHEN** the user taps an available Valve tile
- **THEN** its popup opens with the bound entity's name, one state header and its eligible controls, and the tap sends zero device commands

#### Scenario: The popup is shown in European Portuguese

- **WHEN** a connected native valve supports OPEN, CLOSE and STOP and the dashboard language is pt-PT
- **THEN** its slides read Abrir and Fechar, and its Stop button reads Parar while moving. Each control has an accessible name with its localized action and the target name

#### Scenario: An available valve changes state with the popup open

- **WHEN** HA reports `open`, `closed`, `opening` or `closing`
- **THEN** the tile and header show respectively Open with blue and `mdi:valve-open`, Closed with neutral and `mdi:valve-closed`, Opening with orange and `mdi:valve`, or Closing with orange and `mdi:valve`
- **AND** the header updates in place and the action rows identify their direction without repeating the header state

#### Scenario: The binding is unknown, unavailable, missing or disconnected

- **WHEN** HA reports `unknown` or `unavailable`, the target disappears, or the HA connection drops
- **THEN** the tile and any open popup use a disabled neutral presentation with the fallback `mdi:valve` icon, and all device actions are disabled. Stop is absent even if a disconnected client retains a cached motion report
- **AND** unknown and unavailable have distinct localized labels, a missing target is identified as unavailable, and a disconnected client retains HA's native connection warning

#### Scenario: A valve reports a position

- **WHEN** a valve reports `current_position`, including an intermediate value, with or without SET_POSITION
- **THEN** the card and popup ignore the attribute, show neither a percentage nor a position slider, and derive state and direction eligibility solely from the reported state and relevant action bits

### Requirement: Valve popup control eligibility

Native valves SHALL show a slide for each reported direction bit (OPEN=1, CLOSE=2). Switch valves SHALL show both. Slides SHALL disable during motion, at their matching endpoint or on loss of availability. Stop SHALL appear only during available native valve motion with STOP (8). Tracks, thumbs and Stop SHALL each measure at least 48 by 48 CSS pixels. Controls SHALL have localized visible labels and accessible action-plus-target names.

#### Scenario: A stationary valve supports both directions

- **WHEN** a connected native valve supports OPEN and CLOSE and reports closed or open
- **THEN** both slides are visible, with only Open enabled when closed and only Close enabled when open
- **AND** an attempt to slide in the already satisfied direction sends zero calls, and Stop is absent even if STOP is set

#### Scenario: Only one direction is supported

- **WHEN** a native valve reports only OPEN or only CLOSE
- **THEN** the popup shows only that direction's slide, disabled when its endpoint is already reported

#### Scenario: A valve omits supported features or reports zero

- **WHEN** a valve has no `supported_features` attribute or reports 0
- **THEN** the popup for a connected open or closed valve shows its state header with no direction slides and no Stop
- **AND** it sends no command, including when a previous HA update supplied action bits

#### Scenario: A valve advertises position alone

- **WHEN** a connected valve reports only SET_POSITION (4) and `current_position: 50`
- **THEN** the popup shows the reported state with no Open, Close, Stop, percentage or editable position control

#### Scenario: A moving valve lacks Stop

- **WHEN** a valve reports opening or closing without STOP
- **THEN** only the directions with reported bits remain visible, each is disabled, Stop is absent, and attempts to operate the controls send zero calls until a new eligible state is reported

#### Scenario: Stop is independent of direction bits

- **WHEN** a valve reports opening or closing with STOP set
- **THEN** Stop is available, even if neither direction bit is set, and any supported direction slides are disabled
- **AND** Stop disappears as soon as motion ends or the STOP bit clears

#### Scenario: A switch valve has no feature metadata

- **WHEN** a switch is explicitly bound to Valve and reports `on` or `off` with no feature mask
- **THEN** both slides are visible. On shows localized Open, blue and `mdi:valve-open`, with only Close enabled. Off shows localized Closed, neutral and `mdi:valve-closed`, with only Open enabled
- **AND** switch feature bits are ignored, with no moving state or Stop control
