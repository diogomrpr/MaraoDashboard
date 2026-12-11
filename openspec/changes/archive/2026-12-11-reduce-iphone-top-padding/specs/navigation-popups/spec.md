# Spec Delta

## MODIFIED Requirements

### Requirement: Scoped fullscreen shell
Home Assistant's native top bar SHALL be hidden only while an opted-in Marao dashboard is
active in viewing mode with a usable Marao navbar. Leaving Marao SHALL restore the normal Home Assistant shell, including
any padding or other safe-area layout properties modified by Marao. Dashboard
safe-area changes SHALL affect only the active Marao content container and SHALL
NOT alter unrelated native views or the editor's host-managed safe-area layout.

#### Scenario: The fullscreen owner updates the top inset
- **WHEN** the effective top inset or active fullscreen view changes
- **THEN** the owner uses one pure predicate of those inputs to toggle `data-marao-top-flush` on `#view`, present only on the active fullscreen view when the inset exceeds zero
- **AND** all flush CSS depends on the presence of that single attribute

#### Scenario: The user navigates from Marao to native settings
- **WHEN** the active route stops being a Marao dashboard
- **THEN** the native header is restored
- **AND** the layout properties changed by Marao regain their previous values and priorities, including top padding, with no stale override on the native view
- **WHEN** the user returns to Marao with a positive effective top inset and both shortcuts off
- **THEN** the active fullscreen view again uses exactly the resolved top inset and its leading Sections or Masonry card and container again have zero top margin and padding respectively

#### Scenario: Home Assistant replaces the active view
- **WHEN** navigation or rendering replaces the Marao view container
- **THEN** the new active container receives the current safe-area layout once
- **AND** unrelated or retained native containers do not inherit Marao layout overrides

#### Scenario: Native editing owns the page
- **WHEN** an administrator enters dashboard or card editing
- **THEN** HA's native page navigation, Done and editing controls/layout are visible and unobstructed, and Marao's navbar cannot activate through the editor
- **AND** viewing overrides return only after editing ends in the same opted-in dashboard

#### Scenario: The editing view is replaced under the Marao theme
- **WHEN** HA replaces the active view after a page switch while dashboard edit mode remains active
- **THEN** the replacement retains its visible native edit header, page navigation, Done and host-managed safe-area spacing
- **AND** no theme update or delayed fullscreen callback hides those controls or restores the floating viewing navbar early

#### Scenario: All Marao editing entry points are hidden
- **WHEN** navigation is explicitly empty and both main-page shortcuts are disabled
- **THEN** administrators retain HA's visible native header/edit controls
- **AND** the removed internal editor route is not required to recover editing access

#### Scenario: The registered entry cannot execute

- **WHEN** an ordinary HA dashboard with native tabs opens in a fresh document and the registered Marao resource fails
- **THEN** HA's own header and available view tabs retain their native behavior, including navigating to a second view
- **AND** recovery remains available through the host's normal browser or Companion app facilities

#### Scenario: Marao gains and loses a usable navbar

- **WHEN** Marao has only a placeholder, an invalid configuration, a deliberately empty bar or a standalone cache control
- **THEN** HA's header remains under HA control
- **WHEN** Marao displays an enabled configured destination, directly or through its overflow menu
- **THEN** the dashboard can switch to its configured floating navbar and hide the native header
- **WHEN** the bar is removed or loses its last usable destination
- **THEN** Marao releases the header without a reload, including on a secondary view and for a non-admin user

#### Scenario: A healthy navbar survives an unrelated failure

- **WHEN** an optional renderer fails or a same-dashboard view is replaced while a valid floating navbar remains usable
- **THEN** the existing navbar keeps its routes and recovery action without exposing duplicate navigation
- **AND** an open modal retains exclusive input and native edit mode retains its own header

### Requirement: Navbar is the first usable Marao surface
Once HA supplies a valid nonempty navbar configuration, Marao SHALL make navigation and its frontend-refresh hold the first usable Marao surface, independently of optional dashboard content readiness. This SHALL work for generated, native-dashboard and standalone native navbar hosts without waiting for entity data or a server-side card-compilation response.

#### Scenario: Tap recovery before optional content is ready
- **WHEN** a configured dashboard with `show_cache_reset: true` opens on its main page while optional content is delayed or fails
- **THEN** a top-right refresh button is available with the early navigation surface
- **AND** its visible touch target is at least 48px square and its inline icon has no optional rendering dependency
- **WHEN** the user taps it once
- **THEN** the existing cache-clear/reload action runs once with the existing dirty/edit/preview/inert protection and refresh feedback, independently of the administrator hold menu
- **AND** the existing navbar hold remains available
- **AND** the button does not obscure page content or the native edit action

#### Scenario: Recovery button is limited to the main page
- **WHEN** navigation changes to a page other than the dashboard's first configured view
- **THEN** the top-right refresh button is hidden
- **WHEN** navigation returns to that main view or the dashboard-root URL with refresh explicitly enabled
- **THEN** the button is visible again without waiting for optional content

#### Scenario: Cold startup with slow content
- **WHEN** a configured dashboard opens with an empty browser cache and optional card, history, camera-event or editor resources are delayed
- **THEN** navigation and its localized refresh progress are operable while those optional resources remain unresolved
- **AND** the critical navigation/recovery components were registered before optional module requests began
- **AND** native navbar initialization does not request server-side card compilation or entity metadata

#### Scenario: Optional content cannot load
- **WHEN** an optional module fails or a camera stream never becomes ready after navbar configuration is available
- **THEN** navigation and the refresh hold remain usable
- **AND** the content failure remains observable rather than being hidden or reported as successful loading

#### Scenario: Saved routes are available during a connection loss
- **WHEN** an existing page has its navbar configuration and HA disconnects
- **THEN** local navigation and hold feedback remain usable without a successful WebSocket exchange
- **AND** HA's native connection warning remains available

### Requirement: Uninterrupted refresh hold across the horizontal navbar
For non-administrators, a continuous eligible primary-pointer hold of 2000 milliseconds SHALL request one frontend refresh anywhere on the visible horizontal pill, including padding, gaps, destinations, icon descendants and More. Browser URL previews, context menus, selection and dragging SHALL NOT interrupt that hold. The vertical overflow menu SHALL retain its ordinary behavior.

#### Scenario: Android holds a route icon
- **WHEN** a non-administrator holds the selected or an unselected destination icon or its nested graphic for two seconds in an Android browser or Companion WebView
- **THEN** visible progress continues to one refresh without an intervening URL preview, link menu, selection or drag UI
- **AND** the hold and its release do not navigate to that destination

#### Scenario: Holding the background or More
- **WHEN** a non-administrator completes the same hold on pill padding, a gap, a route control's non-icon area or More
- **THEN** each area triggers the same single refresh and feedback
- **AND** More does not open or close the overflow menu as a side effect of the completed hold

#### Scenario: Ordinary navigation and overflow remain usable
- **WHEN** a user makes a short tap or ordinary keyboard activation on a destination or More, or scrolls/selects in the vertical overflow menu
- **THEN** the corresponding existing action occurs once without a two-second delay
- **AND** no refresh starts and unrelated browser/page gestures remain unaffected

#### Scenario: An interrupted hold is not completed later
- **WHEN** a hold releases after arming but before two seconds, moves beyond the existing tolerance, leaves the bar, gains another contact, scrolls, loses focus/visibility, changes route or loses its owner
- **THEN** progress and completion timers are cancelled without refreshing or activating the held control
- **AND** the next independent short tap or eligible hold works normally

#### Scenario: Narrow and enlarged feedback
- **WHEN** holding or recovery feedback appears in English or Portuguese at 320 CSS pixels, phone portrait/landscape, bold text, 200% text, 200% zoom or bold plus 200% text
- **THEN** essential copy wraps within safe bounds and controls remain visibly at least 48 by 48 CSS pixels
- **AND** the one-row navbar, active-route cues, safe-area placement and popup layering remain intact

#### Scenario: Scrolling the main page
- **WHEN** the main page scrolls with the cache shortcut enabled
- **THEN** the top-right cache button scrolls away as part of the page content rather than staying fixed or sticky
- **AND** no duplicate button or reserved top-button gap appears on secondary pages, while the bottom navbar retains its floating placement

### Requirement: Configurable main-page cache reset visibility
The shared navbar SHALL show refresh only for `show_cache_reset: true` and edit only for `show_editor_button: true` with an administrator and available editor. Eligible shortcuts SHALL precede the main-page cards in normal flow. With neither eligible, the DOM SHALL contain no `[data-marao-page-refresh]` and the row SHALL reserve zero height, padding or margin. Automatic refresh and navbar-hold recovery SHALL remain available.

#### Scenario: The shortcut is disabled
- **WHEN** the main page is displayed with `show_cache_reset: false` and no eligible editor shortcut
- **THEN** the active view contains no `[data-marao-page-refresh]` element, including when both flags are explicitly false, and no placeholder, height, padding or margin is reserved for it

#### Scenario: The shortcut is enabled
- **WHEN** the cache option is explicitly true
- **THEN** the existing button is available only on the main page and scrolls with its content

#### Scenario: Default settings on a saved dashboard
- **WHEN** an administrator or regular user opens a main page whose saved configuration omits both settings
- **THEN** on every device the active view contains no `[data-marao-page-refresh]` element and reserves zero height, padding or margin for the row
- **AND** reading the dashboard leaves its saved configuration untouched

#### Scenario: Independently enabled shortcuts
- **WHEN** one or both settings are explicitly true on the main page
- **THEN** each eligible shortcut has a visible target of at least 48 × 48 CSS pixels and activates its existing guarded action once
- **AND** turning off one removes its button, turning off the last removes the entire row, and secondary pages reserve no row

#### Scenario: An opted-in shortcut shares the main page with cards
- **WHEN** an eligible shortcut is enabled on a fullscreen main page
- **THEN** the main page shows one right-aligned in-flow row above its cards, and the first card sits below the row

#### Scenario: Shortcuts turn on and off on the mounted main page
- **WHEN** an administrator saves both flags as true on a main page with an available editor, starting with both flags off
- **THEN** one shortcut row appears above the cards with both actions, without a page reload
- **WHEN** the administrator disables one shortcut, then disables the last shortcut in a second save
- **THEN** the first save leaves the other button in the row, and after the second save the active view contains no `[data-marao-page-refresh]`, no placeholder and no row height, padding or margin
- **AND** the first card returns to its original off-state position without a reload

#### Scenario: The row is hidden and the user needs to edit or refresh
- **WHEN** an administrator holds the eligible horizontal navbar for two seconds
- **THEN** Maintenance offers Clear cache and refresh and, when an editor is available, Edit dashboard
- **AND** selecting Edit dashboard enters HA edit mode on an ordinary opted-in dashboard
- **WHEN** a regular user completes the same hold
- **THEN** the existing refresh runs once without exposing editor access
