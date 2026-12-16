## Decisions

Use the optional `marao.appearance` field. An omitted value means `original`. Both variants resolve light and dark colors from the active Home Assistant mode. Apply the palette at the dashboard boundary and reconcile owned properties when changing dashboards. Preserve independent user styling and keep standalone cards independent. Use semantic state and chart colors, preserve textual availability indicators and keep room lighting cues unchanged. The playground uses the same runtime.
