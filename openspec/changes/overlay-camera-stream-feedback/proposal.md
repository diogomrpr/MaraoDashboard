# Overlay stream information on the camera feed

## Why

The reported behavior is that the camera picture appears to move up when the stream-information label appears. A viewer following something near the edge of the frame should see it in the same position before, during and after a status message.

## What Changes

- Place stream information over the bottom of the picture. The feed fills the same rectangle with the same crop whether the label is absent, occupies one line, or wraps. Showing or removing feedback consumes no card height.
- Give the text and any existing recovery button a compact, contrasting backing so the feed remains recognizable behind the overlay. Healthy playback keeps its existing quiet presentation.
- Apply this to inline Camera cards, the camera feed inside a Marao-owned popup, and the fictional still in the documentation preview. The optional camera title keeps its separate row above the feed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `camera-history-content` gains an explicit geometry requirement for stream feedback over live video and still images.

## Impact

The [existing camera presentation proposal](../simplify-camera-card-presentation/proposal.md) already places conditional feedback inside the media area. This follow-up specifies how to tell that the image itself stays fixed. The runtime and documentation preview already use positioned feedback, so the reported visual symptom alone does not identify a layout bug in either path.

The affected family is `custom:marao-camera-card` and its shared renderer. Event lists and recorded-event details are outside scope. This presentation change uses existing labels, options and actions. Saved configurations and generated dashboards require no migration. Playback transport and camera setup are outside scope.
