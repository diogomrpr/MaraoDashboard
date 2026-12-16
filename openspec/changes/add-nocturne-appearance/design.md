## Decisions

Use the optional `marao.appearance` field. An omitted value means `original`. Both variants resolve light and dark colors from the active Home Assistant mode. Apply the palette at the dashboard boundary and reconcile owned properties when changing dashboards. Preserve independent user styling and keep standalone cards independent. Use semantic state and chart colors, preserve textual availability indicators and keep room lighting cues unchanged. The playground uses the same runtime.

## Nocturne in dark mode

For a disposable design review, the installer can build a preview for the test dashboard that renders Nocturne dark even on a light client. The normal package, Original, other dashboards and Home Assistant profile preferences remain independent of this preview.

Use the existing dashboard selection and the client's Home Assistant mode to style Marão components. Share the dark treatment across card families, including late-loading renderers and overlays attached outside the dashboard. Release these styles when the mode, appearance or dashboard changes. Keep Original and Nocturne light unchanged. No per-card setting or saved configuration change is needed.
