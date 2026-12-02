# Tasks

## 1. Registration metadata and creation defaults

- [x] 1.1 Record the implementation starting commit, dirty state, affected registrations and acceptance cases; capture `npm run test:affected -- --snapshot /private/tmp/marao-native-editor-integration.json` before code edits. Verify the snapshot exists, preserve the earlier popup/logo/entity-suggestion changes, and record current installed HA support for the documented callback APIs without changing minimum-version metadata.
- [x] 1.2 Add card-specific documentation URLs through the existing registration owner, including Camera Events and the Energy/Floor Plan tag aliases. Extend the native registration assertion to compare every public destination against the existing documentation manifest, verify no duplicate/third-party registration changes, and document native Help in `native-frontend.md` and the first-card guide.
- [x] 1.3 Pass unused and fallback candidates through the full stub contract and share deterministic availability/compatibility filtering with Camera Events. Extend the existing native-card defaults assertions for unused-before-fallback ordering, duplicate IDs, unavailable/unknown/missing candidates, damper versus used fan, and exhausted pools; verify no unrelated registry fallback, source invention, mutation or action occurs. Reuse localized setup guidance for incomplete drafts and document the behavior.

## 2. Appropriate entity suggestions

- [x] 2.1 Add the bounded role-applicability policy at the native suggestion boundary without tightening general manual/source validators. Extend current assertions for temperature rejecting appliance/weather/energy roles, genuine energy and battery positives, numeric history capability, missing/contradictory metadata, incomplete media apps and strict access controls; verify exact selected targets and no service calls. Document that specialized manual cards remain reachable through By card.
- [x] 2.2 Add a People suggestion for a selected `person.*` using exactly one ordered member and no primary entity or discovered members. Assert complete valid configuration, independent returned objects, absent/wrong-domain rejection and preview inertness. Add a first-card documentation example using an existing safe person fixture; retain existing collection selection/order semantics.

## 3. Effective defaults and HA-language metadata

- [x] 3.1 Audit literal runtime/form defaults and implement narrowly scoped `getDefaultConfig()` declarations for proven omission-equivalent values. Add independent native/editor assertions for omitted/default round trips and genuine false/null/empty/unknown/action/target/layout/visibility/popup changes; verify opening/declaring defaults performs no write or source normalization. Document the declared-versus-context-dependent boundary.
- [x] 3.2 Verify whether disposable `.28` consumes effective-default declarations using its installed public contract/version and one targeted native dirty-state observation when supported. Assert that a genuine draft still needs Save/Cancel and a false default-return prompt is avoided only on a supporting host. If unsupported, retain the unpatched native fallback and record the limitation explicitly rather than claiming the interaction passed; document both supported and older-host behavior.
- [x] 3.3 Refresh only Marao-owned registration text from HA's language through the existing native host/standalone lifecycle, using navigator language before HA context exists. Extend native/bootstrap assertions for English-browser/Portuguese-HA mismatch, later language changes, dashboards without root Marao settings, repeated attachment/disposal, stable callbacks/URLs and untouched third-party entries; verify saved names and active drafts are unchanged. Document that newly created surfaces receive updated labels without forcibly remounting open native dialogs.

## 4. Final verification and disposable installation

- [x] 4.1 Review the task-only source diff, including shared-file hunks, and select `test:affected -- --since /private/tmp/marao-native-editor-integration.json --tier behavior --component native-source,packaging --plan`. Run the small changed-contract assertions from groups 1-3 serially; record exclusions, resolve unknown mappings, and reuse existing safe gallery light/person/room examples rather than adding a new gallery matrix or fake entities.
- [x] 4.2 Rebuild owned editor/HACS assets with `npm run build:hacs`; run the narrow existing package assertion if a helper/module is added, editor reproducibility, strict OpenSpec validation, whitespace and changed-link checks. Verify every public registration retains its editor, preview and sizing contracts and that no backend, format migration or historical fixture rewrite was introduced.
- [x] 4.3 Batch-install the final applicable frontend on disposable `192.168.0.28` through `prepareFrontend()` or the existing scoped preview helper when the native API observation is needed. Verify served assets/readiness and preserve saved dashboard/helper state. Use at most one targeted native visit for Help/default/Save-Cancel integration and safe suggestions as needed; cancel drafts, perform no device actions, and restore any necessary temporary write only after an exact fresh concurrency comparison. Report not installed / not ready for test if installation is blocked.
- [x] 4.4 Compare the final implementation and evidence against all five requested outcomes, including compatibility limits and zero automatic writes/retargeting. Verify no temporary test edits or task-owned watchers/browsers remain, leave the final software installed, and provide the disposable URL with concise actual coverage and a manual Help/creation/default-return/language watch list.

## Workflow follow-up

- The 2026-11-03 request authorizes implementation of all pending proposals and a release.
- Later spec synchronization must preserve the completed `use-home-assistant-dashboard-editor`, popup and entity-suggestion behavior while reconciling the historical native-editing baseline. Archive only completed, verified work when separately requested.
- Pushes, tags and releases require the repository's unit-only publication gate and applicable final-candidate installation checks. Additional full/browser/theme/device/camera campaigns are not authorized by this proposal.

## Implementation record

- Start: `e613bf85422a9b749e58c0618f7f9c5327c6e2dc`; baseline dirty snapshot `/private/tmp/marao-native-editor-integration.json` exists. Earlier popup, navbar, group buttons, editor-preservation, media-logo and entity-picker changes are preserved for this release.
- Consumers: public catalog registrations, Camera Events, native root controller (including ordinary dashboards with no Marao settings), standalone card lifecycle and native editor drafts. Acceptance follows the five outcomes in proposal/specs; no saved format changes or migration.
- Disposable HA reports `2026.10.0`; public metadata, three-argument stub and suggestion callbacks verified against the official HA card/editor contract. Effective-default support will be recorded after the installed native observation. No minimum-version change.

- Development evidence: 63 targeted native-card/editor/bootstrap/package assertions passed serially; 4 documentation example/publication assertions passed. Editor reproducibility, strict validation and whitespace checks passed. Reviewed snapshot behavior plan selects native-source/packaging; camera transport, broad browser/theme/device/upgrade suites excluded per contract. Shared Camera Events changes concern creation/metadata only; prior runtime tests are reused until the publication unit gate.
- Final versioned build installed on `.28`: package `0.26.0`, graph `3b8b6e7e6aa65b8123ae9c23ee79719f397c0dafc84988734a7046416249ef7a`. Existing dashboard and helper state preserved by lightweight preparation; served-asset/readiness checks passed.
- One targeted native visit on HA `2026.10.0`: Light Help URL correct, owned labels Portuguese, omitted-slider off produced a genuine dirty draft. Returning to `true` remained dirty: this host consumes the callback but cannot equate nested `variables` defaults. The approved unsupported-host fallback applies; no native patches or weakened guards, no claim that false prompts are fixed on `.28`. Cancel closed the draft; exact saved document comparison unchanged, 0 saves / 0 services / 0 downloads. Initial pointer activation of HA's internal switch input was intercepted by its visual span; standard keyboard activation completed the check. No product failure was hidden.
- Preview browser/watch closed; no persistent test edits. All five outcomes reviewed, including the explicit nested-default host limitation. Final assets remain installed. Manual watch list: card Help, starter target/source selection, entity recommendations, new picker language, native Save/Cancel/default-return behavior on the user's HA version.

- Preview shutdown returned a diagnostic for an in-flight `MaraoFrontend.release.json` fetch aborted by `Browser.close` at `17:57:14 UTC`; that preview exit is not reported as a clean pass. A fresh read-only installed-manifest check then returned 200 OK and matched the complete `0.26.0` graph. No reinstall, warning suppression or runtime-error relabeling was used.

## Gallery authoring follow-up — 2026-11-07

- [x] Audit the actual saved gallery and realistic pages, recording starting commit, full occurrence inventory, effective configuration fields and shared consumers.
- [x] Complete effective native forms and public Security action discovery; preserve legacy field locations, aliases and opaque data.
- [x] Add shared editor entry points for existing runtime details, popup headers/group actions and native grid/stack editing for legacy containers.
- [x] Correct neutral Light fixture bindings without weakening safety validation; retain exact historical fixtures and Header retirement.
- [x] Extend existing targeted checks with gallery-wide authoring and preservation cases; keep documentation/catalog fields aligned.
- [x] Rebuild and install final frontend, correct only affected safe gallery bindings with exact backup/concurrency comparison, and verify served identity.
- [x] Perform representative native-browser editing/Cancel checks, retain detailed authoring coverage evidence and hand off installed changes.

Authoring follow-up acceptance and limits are recorded in [gallery-authoring-evidence.md](gallery-authoring-evidence.md). Final installed identity: `adc74d52d1926222300d5c7eae3f703629b27145c9843e40cfe91ed4dfb3db22`.

## Requested Chrome audit — 2026-11-07–08

- [x] Visit each individual/combined gallery route and exercise representative existing native editors for every card family, including legacy details and dedicated Floor Plan editing.
- [x] Exercise all 13 filtered templates and Empty, native picker creation, nested dialogs, section/child layout and visibility, duplicate/delete/template recognition, invalid YAML and combined outer Save/Cancel restoration.
- [x] Fix browser-observed grid metadata/loading and nested-dialog lifecycle defects at their shared roots; verify labels and native text-autofill configuration.
- [x] Run focused regressions, rebuild/install final frontend, verify Chrome's active asset identity and restore temporary saved configuration/browser preferences.
- [x] Observe completed physical popup card dragging within/between sections and section reorder. Available input also failed on the ordinary native page; callbacks/move controls do not establish gesture success.

Actual coverage, unresolved environment/fixture diagnostics and the physical-drag limitation are recorded in [chrome-audit-evidence.md](chrome-audit-evidence.md). This record does not replace the earlier historical evidence with an unqualified full-runtime pass.

## Installed pointer-drag verification, 2026-12-02

On disposable HA, a fresh browser mounted the installed native Climate editor with an isolated, unsaved two-section popup. Pointer down, move and release on cards changed the parent draft from AB/CD to BA/CD and then A/CBD. Dragging the native section handle changed the draft to CBD/A. Each result was read from the parent configuration after drop. No move callback was invoked by the check, no dashboard save was made, and no physical phone was used. Earlier installed Save/Cancel and shared-source preservation evidence still applies.
