---
title: Troubleshooting
description: Resolve loading, configuration, location, history and editing problems.
---

Start with the visible error and the affected entity. Keep a copy of the configuration before changing it. A reported failure is useful information; hiding the card does not resolve its cause.

## Marao does not appear in Add card

Confirm HACS installed the **Dashboard** package, the `MaraoFrontend.js` resource is registered once as a JavaScript module, and the complete release files are present. Refresh Home Assistant or reopen the companion app after an update. An old Integration installation needs [migration](../migration/), not an in-place category change.

If the resource fails to load, check the browser's reported URL and status. Do not add a second resource URL to compensate for an incomplete installation.

If the registered resource cannot load, use Home Assistant’s own view tabs to navigate the dashboard. When only a specialty card fails, the Marao navbar stays available. Use **Retry** on the affected card to reload its renderer.

## The external URL shows “Configuration error” on several cards

If Home Assistant's view tabs appear, Home Assistant has loaded the dashboard. Marao's cards and floating navbar also depend on a HACS JavaScript resource. A failed download can affect all of them together while dashboards using built-in cards continue to work. The external address has its own browser cache. After an update it can refer to files from an older release.

The registered `MaraoFrontend.js` contains the configured navbar, its cache recovery action, and ordinary card controls such as lights and sensors. These work as soon as Home Assistant supplies their configuration, even if a release check or a separate script fails. Opening a feature such as the card editor loads its own code on demand.

On a dashboard with Marao navigation enabled, hold the navbar for two seconds. Administrators can select **Clear cache and refresh** in **Maintenance**. For regular users, the hold refreshes the frontend directly. The main-page cache button is off by default and appears only when you enable **Marao settings → Dashboard shortcuts → Show cache reset button**. If only the bottom **Clear cache and reload** button is available, tap it. If the browser cannot execute `MaraoFrontend.js` itself, open the Companion app settings and select **Reset frontend cache**, or hard-refresh the external address in a browser. [Home Assistant cache recovery instructions](https://www.home-assistant.io/faq/#the-home-assistant-user-interface-is-acting-weird)

If the problem persists, these details help identify the cause.

- Open one affected card in Home Assistant's dashboard editor and read its preview error. **Custom element doesn't exist** points to a card that failed to register. A message naming an invalid option points to that card's configuration. The normal dashboard can show the same generic **Configuration error** for either.
- In the browser's Network panel, reload the external address and look for the first failed request under `/hacsfiles/`. Check the filename, HTTP status and response type. A `404` for a versioned script can indicate missing release files or an older cached filename. A `403` or an HTML sign-in page in place of JavaScript points to the external access path. If all scripts arrived, check the first Marao error in the browser console.
- When reporting the problem, include the failing filename, status and error text. Remove private hostnames, query strings and entity identifiers.

## A card is unknown or unavailable

Check its exact `entity_id` in Home Assistant and confirm that the entity itself works. A missing reference is retained so it can be corrected; it is not silently replaced with another device. A disconnected Home Assistant disables device actions until the connection returns.

Some options require capabilities the device must expose. Slider settings cannot add brightness or position support, and open-only access points correctly omit closing.

## A popup or link opens the wrong place

Check the dashboard address and view path. Native page renaming does not automatically repair explicit navbar links or `popup_view` references. A popup layout must be an unambiguous Sections view in the same dashboard. Choose **Automatic** in the card's Popup layout field to use the retained automatic content.

To edit popup content, use **Edit popup** in its saved card's native editor. Save new or modified cards first and reopen their editor. Save-first guidance retains unresolved drafts; a missing or ambiguous linked source is an error, not a request to regenerate the view.

Popup editing does not download a file. If settings and controls differ, stale
controls are disabled until a confirmed update or explicit Edit popup succeeds.
Resolve other unsaved drafts first. Browser storage must be available to stage a
write. If a save cannot be confirmed, reopen the editor to check the saved state;
divergent data remains blocked without rollback or repeated writes.

## The current-room shortcut shows a placeholder

1. Enable Current room in Marao settings and Save.
2. In **Current room → This browser**, choose this browser/WebView's Area sensor. No person is needed.
3. Confirm that the sensor is available and exposes a current nonempty `attributes.area_id`.
4. Map that exact area ID to an existing page in the same dashboard under **Rooms and pages**.

Settings show **this browser/WebView → selected sensor → area ID → page**, including the unresolved stage. Missing/deleted references remain visible for correction. Direct mode ignores person Home/Away and never substitutes an Away page. Existing person setups appear as **Legacy person tracking** and retain their presence/Away rules until you deliberately choose a direct source.

**Clear / Reset this selection** stays unconfigured after reload; returning to person tracking requires **Use legacy person tracking**. **Not saved; applies until reload** means browser persistence failed. A choice survives normal reloads only while the same browser/app storage, HA origin, dashboard and account remain available; separate browsers/profiles/apps need their own selection. Unsupported newer preferences are preserved and require an upgrade before editing.

Current room settings remain administrator-only. Local sensor selection is immediate and independent of shared Save/Cancel; shared room edits appear only in the labelled draft preview until saved. The placeholder deliberately keeps the navbar stable. See [current room](../../features/navigation/).

## Camera events are missing from a filter

Filters search the loaded recent metadata, not the provider's full archive. The event limit applies per camera. Read the source coverage and failure messages: a healthy source can remain usable while another fails.

Protect records without a structured timestamp appear under **Time unavailable** only with All loaded events. Native Netatmo recordings do not have inferred detection types; select All types to include them. Date ranges use Home Assistant's timezone. A custom time that is missing or ambiguous during a daylight-saving change must be corrected.

Real camera playback uses Home Assistant's native transport. Verify the selected camera works there and check the dashboard versus popup stream entity. The website's examples do not test your stream or network.

## History or energy values are empty

Check that the selected entities have recorder/history or statistics data for the requested interval. Missing data stays missing rather than becoming zero. Display units must be compatible with the actual source unit. A missing price can leave energy usable while estimated cost is unavailable.

## A schedule cannot be edited

Schedule administration requires an administrator, supported UI-managed automation/helper APIs and recognized owned records. Customized, partial or newer records can become read-only. Export recovery data and review the native automation and traces before reconciling. Do not delete helpers by display name or repeatedly retry an ambiguous resource write.

## A save or conversion cannot be confirmed

For conversion, keep its recovery download and use the recovery copy's saved-state
check to distinguish original, converted and divergent data. Popup edits instead
use a temporary internal browser transaction and provide no recovery download.
Never replace an uncertain dashboard with a starter configuration. See
[migration and recovery](../migration/).

## Report a reproducible problem

Include the Marao release, Home Assistant version, browser/app, expected result, observed result and a minimal sanitized card configuration. Remove tokens, alarm codes, camera media, household data and private URLs. Name the affected scenario or option so the issue can be reproduced with fictional devices.
