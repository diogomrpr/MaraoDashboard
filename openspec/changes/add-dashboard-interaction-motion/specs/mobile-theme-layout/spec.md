## ADDED Requirements

### Requirement: Authoritative light motion

Marao SHALL give light controls immediate press feedback and transition an eligible light surface or fixed floor-plan marker toward its confirmed tint in approximately 200 ms. A brightness or color thumb SHALL follow the input directly with a local rim while active.

#### Scenario: Adjust a light

- **WHEN** a user adjusts a light and Home Assistant later reports the result
- **THEN** the thumb responds to input immediately and the surface follows authoritative state
- **AND** the spatial anchor and the 48px control remain stable

#### Scenario: Motion is reduced or the light becomes unavailable

- **WHEN** Reduced Motion is active, a tint would compromise foreground contrast, or availability changes to a problem state
- **THEN** the appropriate presentation appears immediately
- **AND** spatial animations elsewhere settle immediately with selection and availability still visible
