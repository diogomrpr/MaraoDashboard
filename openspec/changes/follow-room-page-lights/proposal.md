# Follow lights on saved room pages

## Why

Adding a light card to a room in Home Assistant’s dashboard editor currently updates that page alone. Marao’s Room card reads a saved list of lights, and the starter Home Lights group gets a separate list at creation time. One native save should be enough to keep both in sync with the room page.

## What Changes

- Offer **Follow room page** in the Room card editor and **Follow selected room pages** in the editor for a light Entity Group. The Room card follows one view on the same dashboard. The Home Lights group follows the union of its selected views. The editor shows the selected pages so the relationship is clear even when a page title differs from an HA area name.
- Read membership from the saved configuration of those views. Recognize explicit light bindings on Marao Light cards and ordinary HA Light and Tile cards, including cards inside native sections, grids and stacks. Identify members by their literal `light.*` entity ID. Visibility and live on/off state affect presentation independently of membership. References inside actions, templates, other summaries and popup definitions do not count as room lights.
- Refresh both consumers when HA accepts a dashboard edit, including when the edited room is off screen. Adding, moving, rebinding or deleting a card updates membership without a page reload, a second save or dashboard regeneration. Cancelling a card edit leaves the last saved membership in effect. HA area assignment alone has no effect.
- Use the resolved members for the Room card’s lighting background, accessible state and lights-off button, and for the Home Lights group’s summary, automatic popup and existing group actions. Count each light once per consumer. Keep the existing availability checks and All/Active filter. Saving an edit never sends a light command.
- Make following pages an explicit choice on existing cards. Preserve manual lists, their order, per-member settings and explicit emptiness. Keep groups with a custom popup under their current ownership until the user explicitly chooses automatic details. A renamed or deleted view path produces a readable source error and disables actions that depend on the unresolved membership.

**Acceptance example.** With Living Room followed by both cards, add a lamp that is already on and save in HA. With every other light off, the Room card takes its active background, its lights-off button includes the lamp, and Home Lights shows one active light with the lamp in its Active popup. Move its only card to a followed Office page and save. Living Room loses the lamp, Office gains it, and Home Lights still counts one. Remove its last card and save. The lamp disappears from both summaries and remains an entity in HA.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `native-dashboard-editing` gains optional same-dashboard room-page selection in the existing card editors, with native Save/Cancel semantics and lossless handling of manual settings.
- `card-behaviors` gains page-derived light membership for Room cards and light Entity Groups. Both consume the same rules for recognizing, ordering and deduplicating lights. The automatic group popup uses the same members as its summary.

## Impact

The affected consumers are `md_room_card` and the light variant of `md_entity_group_card`. Source light cards require no new settings. The implementation belongs in native card configuration, validation, localization and shared composition. The existing native host already observes dashboard updates, and linked group popups already read members from saved view cards. Reuse those paths for page lookup and refresh, with membership depending on the selected room views.

The proposed settings are additive. Released native dashboards and converted historical dashboards retain their saved behavior when the settings are absent. Store only the user's source selection and preserve other authored fields. Resolving membership is read-only, so the feature needs no migration, registry subscription or background dashboard writer. Scope is limited to lighting on explicitly followed pages of the current dashboard.
