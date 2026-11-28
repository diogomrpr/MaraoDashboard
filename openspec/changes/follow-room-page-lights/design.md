## Context

The native wrapper already receives the current dashboard configuration from the HA host. Its composition key tracks linked popup views. Room lighting and group summaries already consume explicit IDs, with separate availability and action guards.

## Goals and boundaries

Make saved pages authoritative for opted-in cards while keeping room navigation, registry metadata, manual membership and authored popup layouts independently editable.

## Decisions

- Persist an optional ordered array of same-dashboard view paths, `light_source_pages`, on the native descriptor. A Room accepts exactly one. Use named paths so reordering dashboard tabs cannot retarget a room action. Omitting the field selects manual membership.
- Traverse saved view cards and known native containers only. Materialize the IDs on a private composition descriptor and supply them to the existing state, popup and service-target owners. Keep the saved manual members and their options available for switching back.
- Use the same HA host update that refreshes a linked popup. Include the resolved source or source error and member metadata in composition invalidation. Preserve mounted controls during ordinary HA state changes.
- A linked, embedded or externally authored group popup already owns its contents. Require the user to choose automatic details before following room pages. Missing or ambiguous paths produce a localized error and cannot dispatch against a previous list.

## Risks and compatibility

Existing native and converted cards omit the optional field and require no data migration. Following a room does not rewrite any view or member list. Returning to manual membership restores the saved selection. Use focused composition and editor assertions for membership changes, availability and preservation.
