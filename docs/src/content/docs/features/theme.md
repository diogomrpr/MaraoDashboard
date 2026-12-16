---
title: Theme and interaction
description: Understand Marao's appearance, language and state feedback.
---

Marao provides coordinated light and dark appearances, Montserrat typography and touch-first controls. Its cards retain their own appearance on ordinary Home Assistant dashboards. Dashboard-wide shell changes apply only when [Marao settings](../../start/dashboard/) are enabled, and the normal Home Assistant shell returns when you leave.

## Choose a dashboard appearance

**Original** is the default. To try **Marão Nocturne**, sign in as an administrator, hold the floating navbar for two seconds, then open **Marao settings**. Under **Appearance**, select **Marão Nocturne** and save. Choose **Original** the same way to switch back.

The selection covers every Marao card on this dashboard, including group details, popups, charts and the navbar. You don't need to edit individual cards. Other dashboards keep their own appearance.

Both appearances follow Home Assistant's mode on each device. In dark mode, Nocturne uses graphite surfaces, fine borders and lighter numbers. Room cards pick up a glow from lighting and climate activity, and weather cards use a forest backdrop. In light mode, Nocturne uses soft green surfaces. The current page has a pale navigation indicator in dark mode and a dark one in light mode.

To compare them before saving, open the [Climate example](../../cards/climate/) or the [Climate group example](../../cards/entity-group/). Choose **Appearance** in the playground and switch **Mode** with the same example selected. The playground uses fictional data and leaves your dashboard untouched.

## Language

Set **Language** in your Home Assistant profile to use Marao in English or Portuguese (Portugal). Other languages use English for Marao's own interface text. Dates and numbers follow your Home Assistant formatting preferences. Saved card names, custom labels, and names supplied by integrations retain their original spelling.

## State feedback

Cards use Home Assistant's reported state. Active, inactive, loading, disabled, unknown and unavailable states have distinct presentation. An unavailable reading does not become zero, and disconnected controls do not dispatch actions. Home Assistant supplies its native connection warning.

Normal room-lighting state uses the room background and accessible state text without an extra lighting-status row. Other families retain their relevant non-color cues. Configured abnormal alerts take priority over normal content.

## Touch controls

Buttons and sliders provide strong haptic requests where the browser or companion app supports them. Haptic strength and physical-device feedback depend on that environment.

- Opening or unlocking an access point uses a strict horizontal slide. An incomplete or vertical gesture cancels.
- Closing or locking uses an explicit tap.
- Other risky security actions use a 1.2-second hold with visible progress. Early release or moving outside cancels.
- Sliders show the current value and a separately moving target. Climate controls can preview a requested mode or target while the measured temperature remains authoritative.

Essential names and values wrap when space is tight. Internal grids can show fewer columns without rewriting saved settings. For layout choices, see [Layouts and visibility](../layout/).
