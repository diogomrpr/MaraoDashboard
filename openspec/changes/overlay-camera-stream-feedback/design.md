# Camera stream feedback overlay

## Context

`MaraoCamera.js` owns the runtime media stage, poster, player and localized feedback. Its feedback is already absolutely positioned, but most messages use an opaque full-width card background. `MaraoCards.js` also draws the initial loading placeholder and the inert editor preview. The documentation build substitutes `docs/playground/preview-assets-camera.js`, which draws a fictional still and its own opaque caption. Each path can look like a footer even when its outer frame has the correct height.

## Goals / Non-Goals

Give these surfaces the same visual relationship between picture and label. Keep the optional title in the card body above the stage. Preserve the existing player lifecycle, stream selection, status wording, event sheet and recovery handlers. The change needs no new editor field, validation rule, generator default or saved-data migration.

## Decisions

1. **Let the media stage determine the framing.** The player or still fills the stage edge to edge using its existing fit and alignment. Anchor the feedback to the stage’s lower edge in a separate layer. The label’s dimensions must never feed into image height, padding or centering.
2. **Make the overlay visible as an overlay.** Use a compact contrasting backing immediately around the message and controls. A translucent dark backing with light text is one option that keeps picture detail visible beneath it. Keep long messages within the stage and retain the existing recovery control’s touch area.
3. **Use one Camera presentation rule across render paths.** Share the stage, media and feedback styling where practical across the runtime, loading placeholder, inert editor and documentation renderer. Keep the fictional-image disclaimer in the documentation renderer and use existing runtime localization for actual camera states.

## Risks / Trade-offs

- An unchanged card height can hide a smaller or vertically shifted picture. Compare a recognizable landmark in the same fictional still with the label hidden, visible and wrapped. Check both the picture and the card edges.
- A long recovery message can cover part of the picture. Bound the overlay to the stage and allow internal overflow so its text and button remain reachable. Preserve the current separation between recovery taps and the camera’s configured action.
