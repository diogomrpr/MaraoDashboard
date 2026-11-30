## Purpose
Provide deliberate zone heating during missing temperature feedback with one backend owner, confirmed output reporting and persistent recovery independent of any dashboard.

## ADDED Requirements

### Requirement: Logical zone controller contract
The controller SHALL expose a versioned logical switch with exact climate/sensor bindings, request/owner/recovery state, temperature validity, heat permission and confirmed per-output feedback. Request acceptance SHALL NOT imply physical success. Partial/unavailable outputs SHALL remain explicit while the operational logical switch stays available for off. Missing, mismatched or newer metadata SHALL NOT grant start permission.

#### Scenario: A group responds partially
- **WHEN** a requested output group has a mixture of confirmed on, off or unavailable members
- **THEN** its report distinguishes partial or unknown confirmation without claiming complete heat/off success
- **AND** connected clients can request off through the available logical switch for all reachable members

### Requirement: Exclusive manual ownership
An explicit on request SHALL be admitted only without a valid temperature reading, with controller heat permission, all configured outputs available, and a zone in a supported heat/off mode outside cooling. The backend SHALL persist the previous heat/off mode, suspend automatic thermostat ownership and confirm that suspension before sending any on command through the existing climate-control adapter. There SHALL be no automatic manual-on, duration timer or competing output writer.

#### Scenario: A permitted explicit start
- **WHEN** an explicit start is admitted for a zone previously in heat or off
- **THEN** that prior mode is persisted before changing it
- **AND** automatic ownership is suspended and acknowledged before the manual output-on request
- **AND** duplicate requests while manual ownership is active do not resend on

#### Scenario: Permission or output availability is lost
- **WHEN** permission is absent, a required output is unavailable or a cooling mode is active
- **THEN** no new manual on command is sent
- **AND** existing manual heat is ended by a safe off/reconciliation path, with unresolved physical states reported

### Requirement: Persistent stop and autonomous recovery
Off SHALL cancel the manual request and cut reachable outputs without depending on temperature validity or start permission. A user stop SHALL leave the zone off after the reading returns. If the reading returns while a manual request remains active, the backend SHALL end manual output and restore its recorded heat/off mode only after safe output handoff, even with all browsers closed. Cooling SHALL cancel heat and SHALL NOT restore a previous heat mode.

#### Scenario: Stop followed by temperature recovery
- **WHEN** the user requests off during missing temperature and the reading subsequently becomes valid
- **THEN** the request stays cancelled and the zone remains off

#### Scenario: Reading returns with dashboards closed
- **WHEN** a valid reading returns while a persisted manual request is active and no dashboard is open
- **THEN** the backend releases manual ownership and restores the recorded mode after confirmed off/handoff

#### Scenario: Recovery has a missing output
- **WHEN** not all outputs can confirm off during recovery
- **THEN** the backend retains a visible recovery/partial state and does not enable a competing automatic controller

### Requirement: Restart reconciliation without energizing
Startup SHALL reconcile persistent ownership/request/mode memory with current physical output state without replaying an on command. Invalid memory SHALL fail closed. No state-change, startup or periodic reconciliation handler SHALL synthesize a new manual start.

#### Scenario: Restart with retained manual heat
- **WHEN** HA restarts with a recorded manual request and confirmed output state
- **THEN** the controller reconciles ownership and reports the physical state without issuing another on
- **AND** a recovered reading can complete safe restoration without a browser

#### Scenario: Interrupted or corrupt memory
- **WHEN** a restart finds invalid memory or a previously requested output is now off/unknown
- **THEN** the discrepancy remains explicit, automatic start is blocked, and connected off remains available
