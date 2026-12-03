# Tasks

## 1. Camera presentation and documentation preview

- [x] 1.1 Create an isolated Camera design task. Use the existing fictional still to compare picture landmarks, crop and card edges with the stream label hidden and visible. Identify whether the affected path moves the image, covers it with an opaque strip, or does both.
- [x] 1.2 Implement the [overlay geometry](specs/camera-history-content/spec.md) in the Camera presentation owners. Check the runtime stage, initial loading placeholder, inert editor, popup feed and documentation adapter for consistent media bounds and bottom anchoring. Preserve the existing recovery handlers and optional title row.
- [x] 1.3 Update the camera card documentation and its fictional gallery example. Inspect one narrow still-image example with a single-line and a wrapped message. Verify the same landmark stays fixed, the card height stays constant, and any recovery button remains readable and touch-sized. Camera playback and transport checks remain manual-only.

## 2. Apply the reviewed design

- [x] 2.1 Once application is authorized, review the Camera design task’s patch and consumer scope with `card:apply --plan`. Use `npm run card:apply -- --task <camera-design-task-id>` to promote it and confirm the resulting installation on the disposable Home Assistant instance.

The Camera overlay was promoted with the other reviewed changes through task `four-proposals-20261201`. The 320px fictional-still check held the same image and stage bounds and cover fit through hidden, short, wrapped and cleared feedback. The recovery button kept a 48px touch target. Live playback remains a manual handoff check.

## Application evidence, 2026-12-02

Applied camera-stream-overlay-final. The former full-width opaque background covered the picture. At 320 px the fictional still and its stage remained 320 × 180 with no caption, a single line and wrapped text. Inline, popup, loading and editor surfaces keep the bottom overlay out of flow. Playback was not exercised.
