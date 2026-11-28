# Spec Delta

## ADDED Requirements

### Requirement: Local confirmation of a light toggle

A light card or fixed floor-plan marker SHALL show a single expanding and fading ring around its bulb for about 320 ms when a Home Assistant on/off change can be attributed to that control’s current toggle. Press feedback SHALL be immediate. The ring SHALL preserve the position of the icon, text and touch target and the readability of each confirmed state.

#### Scenario: The same light appears in two places

- **WHEN** a user toggles the light from one ready control and Home Assistant confirms the associated on/off change
- **THEN** that control shows the ring once and both controls display the reported state
- **AND** the other control receives only its normal state and tint update

#### Scenario: Toggle attribution is lost

- **WHEN** a toggle fails, is superseded, cannot be matched to the report, or its control loses availability or changes entity
- **THEN** that request produces no confirmation ring, and the control presents Home Assistant’s current state and any reported error
- **AND** an external state change, brightness adjustment or color adjustment alone does not trigger the ring

#### Scenario: Contrast or motion preferences change the presentation

- **WHEN** an identified toggle is confirmed and blending the surface would make its foreground hard to read
- **THEN** the surface takes the readable tint immediately and the local bulb cue remains distinguishable with motion enabled
- **WHEN** Reduced Motion is enabled at any point
- **THEN** the confirmed state and tint appear immediately, without an expanding ring
