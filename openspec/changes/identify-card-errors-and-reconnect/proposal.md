# Identify card errors and reconnect the affected integration

## Why

“Unavailable” on a dishwasher card can refer to the appliance or one of its sensors. The current availability contract hides the source name. Losing a cycle reading can also change the card’s height just when the user needs to identify the fault.

## What Changes

- Use the full error card to show the affected device or entity name prominently, with the localized fault directly underneath. A refill warning names the refill sensor. Tapping the name opens details with the full names and reasons.
- Keep the same healthy and faulted card dimensions for a given layout, width and text size. Preserve the running dishwasher’s cycle footprint and the idle dishwasher’s compact footprint.
- Place **Reconnect** at the bottom of the full error card. A tap requests the owning integration reload directly for a single eligible source. With several affected sources, it opens the named choices in details. Compact cards adapt the button to the available space.
- Show progress and the result inside the button used to reconnect. On success, its label reads **Integration reload requested** for two seconds, then returns to **Reconnect**. The card keeps showing the fault until Home Assistant reports recovery.

## Capabilities

### Modified Capabilities

- `entity-state-actions` revises individual availability cues and adds source attribution and targeted integration recovery.
- `mobile-theme-layout` specifies equal-size acceptance for named faults on cards with state-dependent layouts.

## Impact

Applies to Marao dashboard cards, native wrappers and owned popup or group-member cards that present an error, including family-specific error renderers. Partially usable group summaries continue to expose individual failures in the member sheet. Supersedes the individual name-omission rule in the completed concise-card-availability change. Existing saved cards gain the behavior through the runtime. No editor option, generated YAML change or data migration is required.

The dishwasher preview demonstrates the full error layout and the rinse-aid warning confirms a simulated reload inside the button. [Design and preview evidence](design.md)
