# Design

## Context

The current gallery and the first motion change supply a retained floating navbar, a guard for the incoming Home Assistant view, contrast-checked light tints and a chart guide. The chart’s release guide currently fades for 180 ms at the selected time. The persistent point or bar and the previous/next controls already establish what the user selected. See the [proposal](proposal.md) for the perceptual problem.

| Before | Proposed treatment | Why |
| --- | --- | --- |
| The 12 px page entrance has 0.4 px left halfway through. | Give the page a 24 px glide with about 5.5 px left halfway through. | The user can still follow direction while the destination comes into view. |
| Every visible copy of a light receives the same confirmed tint. | Add a single local ring to the bulb that sent the toggle. | The user can identify which control responded even when the tint must snap for contrast. |
| The guide fades across the height of the plot after a scrub. | Finish on the plotted point or the boundary of the selected interval. | Its position shows exactly which reading the user chose. |

**Review verdict.** Revise the current navigation entrance. Its direction disappears too early. Preserve direct tracking during input and concentrate the extra emphasis on confirmed outcomes.

## Goals / Non-Goals

**Goals.** Make the route easy to follow at normal playback speed and give each completed light or chart action a finish at the place the user touched. Keep actions responsive throughout the animation.

**Non-goals.** Global retiming, changes to the dashboard editor or generator, new interaction settings, and new haptic or service behavior are outside scope. The existing gesture hint, localized state labels and readouts already convey the meaning of the cues.

## Decisions

### Keep the middle of the glide visible

Start the preview with `cubic-bezier(.25,.46,.45,.94)` for the circle (320 ms) and the incoming page (340 ms, 24 CSS pixels). The curve travels about 45% of the way by the first quarter and 77% by halfway. The current curve travels about 78% and 97% at those points. Changing only the duration would retain that front-loaded movement. The chosen curve lands exactly at the destination on its first approach.

The navbar circle leads as soon as the current route changes. The page follows as soon as the mounted view index matches the URL. Their animations can overlap freely. There is no artificial delay for a fast mount, and no departing-page animation to keep media or stale controls on screen. A fade alone handles ambiguous page order. Back uses the same mount guard and the reverse direction when known.

Keep the transform on the existing indicator in `MaraoNavigation.js`. Retarget from its drawn position when another route is selected. Preserve continuity across equivalent navbar configuration refreshes. If a true layout change repartitions routes, snap to the newly valid slot. Cancel a superseded page entrance. Leave the shared `enterContent` defaults in `MaraoPressFeedback.js` in place for detail sheets. Keep the glide timings and curve distinct from the existing theme values shared by overflow menus and other controls.

This uses the motion review’s frequency and interruption checks and the choreography skill’s guidance on overlapping two related movements. The longer navigation timings address the user’s normal-speed feedback. Immediate activation and the phone preview are the acceptance checks for that trade-off. [Review Animations](https://github.com/emilkowalski/skills/tree/main/skills/review-animations) · [Choreograph](https://github.com/emilkowalski/skills/tree/main/skills/choreograph)

### Confirm a toggle on the bulb that sent it

Keep immediate press feedback and the existing guarded 200 ms tint. Draw one pointer-transparent ring around the initiating bulb, expanding its radius about 5 CSS pixels and fading over 320 ms. Use a contrasting local foreground and keep the ring clear of labels. Apply the same treatment to the individual light-card owner and the fixed floor-plan marker. A tint-only approach misses legitimate changes where foreground contrast requires an immediate color switch.

Record only a locally dispatched binary toggle with its initiating control, target identity and revision. Match a changed on/off report to the current request using Home Assistant’s service and state context when available. Check on both service resolution and state delivery so either order works. Success from the service alone is insufficient. Superseded or failed requests, a changed or removed control, or unavailable state discard the cue. When attribution is unavailable, display the normal authoritative state and tint. No global entity-wide pulse, polling or request retry is needed. Reuse the dispatch owners in `MaraoCards.js` and `MaraoFloorPlanCard.js` and keep the tint’s readability guard in `MaraoLightCapabilities.js`.

### Finish a chart selection at the data

Keep native touch handling and direct guide tracking. At the shared explicit selection in `frontend_src/history-chart.js`, place one noninteractive overlay after the plot resolves its scales. On a numeric or stepped power trace, expand a ring around the source reading. On energy bars, emphasize the selected interval’s actual outline. For zero use the interval baseline, and for a missing interval use a time-axis tick with its missing readout. Fade the emphasis over about 280 ms while retaining the ordinary selection. A full-height release line alone identifies the time but cannot show the selected value or interval boundaries.

Use the retained plot layout in `MaraoHistoryLayout.js`. Touch release, tap and the existing reading/interval buttons share one commit path. The power toolbar’s period arrows change the range and do not select a reading. Reset, a new drag, teardown or supersession clears stale emphasis. Chart redraws and asynchronous results never start an animation. Rebuild the shipped chart bundle through the existing frontend build.

## Risks / Trade-offs

- **Slow Home Assistant mount** → Keep the navbar responsive and wait for the matching view before animating content. Never use an animation timer to advance routing.
- **Duplicate feedback or misleading confirmation** → Use one transient cue per initiating control or committed selection. Keep reported state, the persistent readout and existing error handling independent of that decoration.
- **Reduced Motion during a transition** → Cancel active animations and show their final static route, light state or selected data immediately. Keep each touch target at least 48 CSS pixels and preserve native scroll and pinch.

## Migration Plan

Preview all three interactions in one isolated revision using the existing fictional Lights, Energy and Activity journey. After that revision is approved, promote it with `card:apply` and check one real same-dashboard switch on disposable Home Assistant. This is a frontend-only update. Rolling back the frontend assets restores the previous motion without a saved-data conversion.
