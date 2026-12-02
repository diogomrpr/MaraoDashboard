# Keep the Climate card familiar when temperature is missing

## Why

When a temperature sensor stops reporting, the current Climate fallback replaces the usual readings layout with a message and two buttons. Its background can still show the thermostat’s heating color while the manual outputs report off.

## What Changes

- Keep the working card’s dimensions, title, typography, optional humidity and activity line. Show two literal hyphens (`--`) in the measured-temperature slot and one vertical on/off switch in the target selector’s slot. Use the same treatment in Climate-owned details and Climate cards displayed as group members.
- With a manual heating controller, use the normal heating background when all outputs confirm on and the normal off background when all confirm off. Partial or unconfirmed output uses a neutral surface, a readable status and an explicit Off action when the controller can accept it.
- When a thermostat supplies its own measurement and loses it, offer the power action its capabilities support. Restore numeric controls when a valid reading returns and the controller has released manual ownership.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `card-behaviors` refines the existing manual-heating fallback and defines its appearance across Climate surfaces.
- `entity-state-actions` defines how the single control selects a supported native thermostat power action when no manual bindings are configured.

## Impact

The change is scoped to the Climate renderer, its existing gallery examples and card documentation. Saved card options, generated dashboard structures and the controller feedback format remain compatible. Controller arbitration, persistence, the editor schema and other card families are outside scope.

This follows the [manual-heating proposal](../add-climate-manual-heating/proposal.md). Its two-button presentation and blanket preservation of unbound thermostats are superseded specifically for a missing reading. The reference is Climate design task `813b7163-3f84-4e03-b4b6-0bcdcd8ba6b0`, revision 2. That revision is available for design review.

The [Climate popup and mode selector proposal](../add-climate-popup-countdowns/proposal.md) carries this fallback into the final popup layout and specifies the timer pickers and on-card mode button.
