# Climate popup, countdown timers and on-card mode selector

## Why

A thermostat user needs to see the current reading immediately, change modes from either card layout, and schedule an on or off action without opening another thermostat screen. The final design uses one mode button and gives each timer its own picker.

## What Changes

- **Thermostat popup.** Use one surface in the thermostat’s mode color. Put the thermostat name beside Close and the measured temperature with its degree symbol directly beneath it. Align the name and reading on the left. Center Close directly over the scalar selector, range selector or power switch on the right. Keep optional humidity and reported activity with the reading. When the reading is missing, show `--` and use the existing power-switch fallback.
- **Timer layout.** Place the current-mode button above two equal-width buttons, On timer on the left and Off timer on the right. Center the target selector beneath Close and align its bottom edge with the bottom of the timer row.
- **Timer pickers.** Either idle button expands from its own position into hours and minutes wheels filling the popup below the header. Back and Close align in the header. **Start timer** starts only the chosen helper. During a countdown the same button shows its timer icon and remaining time. Tapping it cancels that timer immediately.
- **Mode selection.** The current-mode button shows an icon and a localized name. It opens a two-column grid of supported modes with icons and labels. The selected tile has a highlighted background and no checkmark. When built-in details are disabled, the same button sits below the card’s reading, beside the selector, and opens the chooser directly. Selecting a mode returns to the originating view.
- **Configuration.** Countdown controls are opt-in and use two distinct Home Assistant timer helpers. The existing `show_mode_buttons` setting governs the single inline button. Existing saved cards require no migration.

## Capabilities

- `card-behaviors` defines the thermostat details, picker actions, and the two entry points for mode selection.
- `mobile-theme-layout` updates the Climate choice control in the stable card geometry requirement.

## Impact

This change covers native and generated Climate cards and Climate-owned details opened from a group. The existing selector, mode palette, pending-state handling and missing-temperature behavior supply the same values across those surfaces. Custom actions and authored popup layouts keep their saved behavior.

The design reference is Climate preview `813b7163-3f84-4e03-b4b6-0bcdcd8ba6b0`, revision 26. When syncing the specs, apply this change after [compact Climate cards and popups](../compact-climate-card-and-popup/proposal.md). It supersedes that change’s reserved lower-left space and icon-only mode buttons. [Design and configuration](design.md) · [Implementation tasks](tasks.md)
