# Spec Delta

## ADDED Requirements

### Requirement: Visible completion of a chart selection

On a user-committed selection, an interactive detail chart SHALL emphasize the selected numeric or power reading with a ring at its plotted coordinates, or outline the selected energy interval for about 280 ms. The displayed value, timestamp and persistent selection SHALL be available immediately. The cue SHALL be local to the plot and shall never invent a reading.

#### Scenario: Inspect and release a reading

- **WHEN** the user scrubs horizontally on a line chart
- **THEN** the guide and value track the real sample under selection with no completion cue, haptic or dependent request during the drag
- **WHEN** the user releases, taps a reading or uses an available previous/next reading control
- **THEN** one cue appears at the committed timestamp and value, and the selected marker and readout remain after it fades
- **AND** the cue adds no haptic or data request to the selection itself

#### Scenario: Inspect energy with a zero or a gap

- **WHEN** the user selects an energy interval by tap, completed scrub or an interval arrow
- **THEN** the emphasis identifies that interval at its actual width and measured height
- **AND** a measured zero keeps its zero readout and baseline marker, while a selectable missing interval uses a time-axis tick and its missing-data readout

#### Scenario: Supersede or cancel an inspection

- **WHEN** a newer selection commits before the previous cue finishes
- **THEN** only the new selection receives emphasis
- **WHEN** a drag is cancelled, becomes a native scroll or pinch, or the chart redraws from new data
- **THEN** no new completion cue occurs and the existing selection rules are preserved

#### Scenario: Inspect with Reduced Motion

- **WHEN** Reduced Motion is enabled before or during an inspection
- **THEN** the static point, bar or interval marker and its readout identify the selection immediately, with no expanding or fading cue
