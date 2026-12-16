## 1. Design preview

- [x] Show the mode-colored thermostat sheet with the name beside Close and the measured reading with a degree symbol aligned directly below.
- [x] Place the two timer actions beside the temperature selector and show the mode button in the left position when timers are disabled.
- [x] Open each timer’s hours/minutes wheels from its button, align Back and Close, and show active countdowns in their originating buttons.
- [x] Share the two-column mode chooser between the thermostat popup and the single button on inline cards. Cover selection, dismissal and the hidden-selector setting.
- [x] Document the editor settings, helper ownership and fictional examples on the Climate design page.

## 2. Implementation after approval

- [x] Align editor, catalog and generator handling for the opt-in timer setting and two distinct helper bindings. Preserve existing mode settings, saved layouts and explicit actions.
- [x] Promote the reviewed Climate design, run the focused Climate checks and install the final changes on the disposable Home Assistant instance.

The combined application rebased the Climate design from task `813b7163-3f84-4e03-b4b6-0bcdcd8ba6b0` revision 21 onto the native-navigation branch. The scoped Climate and native card checks passed. The verified combined package includes the safe Climate countdown example on the disposable dashboard.

In the installed gallery, the Climate countdowns card opened its duration picker, started the On helper independently, then cancelled it from the originating button. Both safe helpers were idle at handoff.

## Application evidence, 2026-12-02

Applied Climate revision 26. The Python page and grouped generator paths share timer validation, the native editor and both catalogs expose the opt-in settings, and the focused compatibility check preserves saved options. Installed on the disposable native dashboard.
