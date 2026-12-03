## 1. Error presentation

- [x] 1.1 Inventory shared and family-specific fault surfaces, including alarm controls, appliances, camera/content errors, native cards and group-member details. Trace each cause to its actual source. Extend the shared problem model and migrate consumers while preserving existing error priority, redaction and disabled-action rules.
- [x] 1.2 Render the full error card with the affected device or entity name prominent, its reason beneath and a tap on the name to open details. Adapt the layout for compact cards, preserve usable partial-state controls and retain the compact idle or expanded running dishwasher footprint through failure and recovery.

## 2. Targeted integration reload

- [x] 2.1 Resolve the owning entry from the entity or device registry. Place Reconnect at the bottom of the full card for direct single-source reloads. For multiple sources open the named choices in details. Recheck admin, connection, service and target on dispatch.
- [x] 2.2 Use the same native reload action and per-source feedback on the card and in details. Replace the button caption with progress, a two-second success confirmation, or a readable rejection with retry. Guard duplicate requests and reconcile the fault from authoritative state.

## 3. Verification and handoff

- [x] 3.1 Add focused assertions for primary and auxiliary attribution, entity-only and device-only entry resolution, ambiguous or missing ownership, authorization, duplicate taps, rejection and retry. Verify the exact entry ID and call count against safe fixtures.
- [x] 3.2 Compare the same card at a fixed width and text size through healthy, faulted and recovered running and idle layouts. Check the name, reason and details action. In the rinse-aid example, tap Reconnect and verify that the confirmation replaces the button label, the label resets and the card keeps its height. Check that compact buttons expose the feedback text too.
- [x] 3.3 Update the quality guide’s name-omission rule and existing documentation and gallery examples. Reconcile the design preview with these requirements and promote the authorized revision through the card-design apply workflow, including installation on the disposable instance.

## Application evidence, 2026-12-02

Applied card-error-reconnect-final revision 4 and installed on the disposable dashboard. The six selected frontend files passed 246 tests. With fictional data at 320 px the healthy, faulted and recovered dishwasher remained 112 px high at idle and 264.5 px during a cycle. One direct activation sent one reload for the rinse-aid entry, with confirmation and label reset. At 170 px the confirming button measured 146 × 62 px and displayed the full caption.

The final dispatch revision uses Marao’s shared service rejection handler. Its 162 selected checks passed, including the cross-family service boundary and duplicate/retry assertions. The installer verified final asset identity `a9aceae4f0315dbca17772674db881eb32ecdf7e0eacce97d97cf89c8c51770f`.
