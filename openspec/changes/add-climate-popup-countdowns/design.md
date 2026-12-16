## Thermostat layout

Use the Climate card’s existing background and foreground across the header, body and open pickers. Heat and Cool use their mode colors and Off uses the neutral surface. The same renderer supplies confirmed manual-heating and availability colors. Readings sit directly on the sheet, with no inner card border or shadow.

Place the thermostat name once in the header, vertically centered beside the 48px Close button. Let long names wrap. Align the name, reading, controls and pickers on a 16px horizontal inset. Give the header 12px above its row and 4px below. Put the measured temperature, including its degree symbol, directly underneath, followed by configured humidity and reported activity. Leave 8px before the controls and reserve the bottom inset once, allowing for the device safe area. Center the 48px Close button and the target control on the same vertical line. Scalar targets, ranges and the missing-reading switch share the same right column. The missing-temperature layout uses `--` and the existing power switch in the target control’s position.

| Countdown setting | Popup body layout |
| --- | --- |
| Disabled or omitted | Stack the reading, optional humidity, activity and current-mode button on the left. Start the target selector alongside the reading on the right. The taller column sets the body height. At very narrow widths the controls can stack. |
| Enabled | Show the mode above the side-by-side timer buttons. Keep the target selector on the right, centered beneath Close, with its bottom edge level with both timer buttons. |

The two pill-shaped timer buttons share one row with a 6px gap. Each shows its action icon and label or remaining time.

## Mode chooser

Use one button showing the current mode’s icon, localized name and forward chevron. List only supported modes in reported order, filling two equal columns row by row. Each tile has a localized label, a representative icon and a minimum 48px touch target. Highlight the selected tile’s background and expose its pressed state. Omit the checkmark.

| Entry point | Opening and returning |
| --- | --- |
| Inside thermostat details | Expand from the button to fill the area below the header. Show Back, **Mode** and Close. Back or Escape restores focus to the button. Close dismisses the thermostat. |
| Directly on the dashboard card | With `variables.enable_popup: false`, show the same current-mode button alongside the card’s existing temperature controls when `variables.show_mode_buttons` is true or omitted. Expand directly into a **Mode** modal with a Close button. Selecting, closing or pressing Escape returns to the card. Explicit false hides the inline button. |

Choosing a different supported mode sends one request and updates the originating button through the existing pending-state rules. Choosing the current mode or dismissing the chooser sends no request. Opening any chooser moves focus into it. Respect reduced motion, keep the background inert, and allow the choices to scroll within the sheet.

## On and off countdowns

Each idle timer opens its own picker from the tapped button’s rounded bounds. Over 300 ms, the upper edge lifts and widens, the sides unfold in a curved taper, and the lower edge widens to fill the body beneath the header. The wheels keep their final dimensions as the content moves into place. With reduced motion the picker appears in its final position immediately. The body scrolls when space is limited so the confirm button stays within reach. Align Back on the left and Close on the right, with **On timer** or **Off timer** between them. The hours wheel offers 0–120 and the minutes wheel 0–59. Users can scroll, tap a visible value or use the arrow keys. Both timers initially offer 30 minutes and independently remember their last confirmed duration while details remain open.

Measure the button before the heading changes. Hide the expanded button in place so a wrapped title cannot reveal a second copy at its new position. Restore its visibility before returning focus. When a wrapped title moves the top of the body below the tapped button, the upper edge still lifts before settling under the title. Extend the painted area behind the header just far enough for that lift and offset the form by the same amount to preserve wheel geometry. If the width changes during the entrance, continue from each wheel’s visible center as its column resizes. When Close interrupts the entrance, the exit holds the last visible picker frame and disables interaction until the popup is removed.

In linked Climate details, apply the thermostat’s mode colors and contrasting header buttons while the duration picker is open. Cap its preferred minimum height at the sheet’s configured maximum height and let the picker body scroll. Restore the authored colors on dismissal. Read countdown settings from the eligible detail card. Preserve the existing timer eligibility and Mode entry points.

| Action | Result |
| --- | --- |
| Start a positive duration | Send one immediate start request to the selected helper with the duration in seconds and contract the picker into its originating button. Zero leaves Start timer disabled. |
| Back or Escape | Discard the draft and contract from the visible picker outline into the originating timer button. Restore focus to that button when usable or to Close otherwise. Reduced motion returns immediately. |
| Close | Discard the draft and close the thermostat. A countdown already running continues. |
| Tap a running or paused timer | Cancel that helper immediately. Its button shows a timer icon and remaining time until confirmation. The other helper continues independently. |

Countdowns default to disabled. The editor binds distinct `timer.*` entities through `variables.on_timer_entity` and `variables.off_timer_entity`. Home Assistant owns each countdown. Its configured `timer.finished` automation performs the corresponding thermostat power action. Disabling the feature retains the helper selections and leaves running timers alone. If a helper starts elsewhere, dismiss its open draft and follow the reported state. An unavailable helper disables its own control. The missing-temperature fallback can cancel a running timer when supported and does not start a new one.
