# Spec Delta

## ADDED Requirements

### Requirement: Specialty card loading through the Home Assistant lifecycle

The registered Marao core SHALL expose the existing specialty card types to Home Assistant. Connecting a configured card SHALL request its renderer using the active package identity. A saved reference alone SHALL cause no renderer download. The same behavior SHALL apply to raw cards, composed cards, opened sheets and unsaved editor previews.

#### Scenario: An ordinary view contains an unmounted specialty

- **WHEN** a light and sensor are mounted and a timeline is present only in an unopened popup, another view, or a conditional branch whose child HA has not created
- **THEN** the ordinary cards and configured navbar work from the registered entry and the timeline renderer receives zero requests
- **WHEN** HA connects the timeline in that branch or the user opens the sheet
- **THEN** that instance renders using its current configuration and HA state

#### Scenario: Raw and composed instances share a feature

- **WHEN** HA creates a raw specialty card on an ordinary dashboard without Marao navbar settings and a second instance needs the same module before it resolves
- **THEN** both instances use one in-flight request and display their own configurations
- **AND** the existing card names, layout sizing and supported picker and editor methods remain available before the renderer arrives

#### Scenario: Editing or removal during a download

- **WHEN** a user configures a specialty in an unsaved preview and replaces its configuration or removes the element during loading
- **THEN** the connected instance uses its latest configuration, state and preview restrictions
- **AND** a detached instance creates no renderer or device action on completion

#### Scenario: A specialty download fails

- **WHEN** an import fails while the registered core is healthy
- **THEN** only connected instances needing that renderer show a localized error and an explicit retry
- **AND** ordinary controls, other features, navigation and guarded cache recovery remain usable
- **WHEN** the feature becomes reachable and the user retries
- **THEN** the card renders without a dashboard reload or an automatic retry loop

#### Scenario: A historical card configuration is opened

- **WHEN** HA opens a released raw type, a catalog adapter, the legacy Frigate events alias or an attribute-configured timeline
- **THEN** it retains its supported options, sizing, editability and action restrictions without converting or writing the dashboard
