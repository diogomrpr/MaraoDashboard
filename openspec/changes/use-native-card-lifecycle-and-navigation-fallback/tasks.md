# Execution checklist

## 1. Register specialty elements in the existing HACS core

- [x] 1.1 Record the implementation baseline, current diff and affected shared consumers. Capture the scoped `test:affected` snapshot. Use the six public names and four optional modules in the design as the compatibility checklist.
- [x] 1.2 Implement one lifecycle host and register the six raw tags. Keep catalog adapters, existing public APIs, size calculations and supported editor hooks. Replace competing public registrations with guarded private renderer registrations. Extend the existing registration/package checks to cover both event aliases, historical direct imports and a raw timeline configured by attributes.
- [x] 1.3 Reuse the version-pinned import cache and explicit retry path. In the feature-runtime unit check, hold a load across two instances, change state/configuration and detach one instance. Assert one request, current state in the surviving instance, safe preview behavior and successful card-local retry after a failed request.

## 2. Remove duplicate feature discovery

- [x] 2.1 Replace view and popup traversal for specialty downloads with actual card mounts. Update the native adapter and offline preview to follow the same lifecycle. Keep opt-in camera preloading and the existing lazy editor path independent. Build the generated assets and confirm the registered file still excludes the optional renderer modules.
- [x] 2.2 Extend the existing packaged HACS browser fixture with a specialty present in configuration but unmounted, then mount it through a raw card or unsaved preview. Verify zero specialty requests before mounting, a working renderer afterward, and ordinary controls during an injected failure. Use rendered readiness in affected checks that currently rely on private fields. Update the frontend architecture notes with the new loading boundary.

## 3. Make the native header the navigation fallback

- [x] 3.1 Use one live-navbar readiness check for native-header hiding and emergency-control handoff. Apply it on render, configuration changes and removal. In the navbar and entry-recovery unit checks, cover an empty or invalid bar on a secondary view, a disabled current-room control, and a disabled first control followed by a usable route or overflow destination. Confirm the original header styling and priority return when navigation is lost.
- [x] 3.2 Extend the packaged browser fixture with native tabs. Block the entry on a fresh page and navigate to another view using the tabs. Then allow the core and block an optional renderer. Verify one configured floating navbar and guarded cache recovery, with the native editor and modal protections intact. Document the two recovery paths in troubleshooting.

## 4. Verify the installed change

- [x] 4.1 Review the affected plan for `navbar-startup` and `native-source` and run the selected checks serially. Install the final frontend once on disposable HA `192.168.0.28` with `prepareFrontend()`. Use a fresh browser context with safe fixtures to confirm the **actual HA tabs** navigate with the entry blocked and the **actual Marao navbar** works with a specialty blocked. Verify the saved dashboard before and after and record the test URL and results.

Applied from baseline `462a7692` on `codex/external-navbar-recovery`. The packaged fixture exercised an unmounted configured timeline, a renderer failure and native tab navigation with the entry blocked. On the disposable dashboard, actual Home Assistant tabs navigated from Energy to Rooms with the entry blocked. With the optional energy renderer blocked, its Retry control appeared and the actual Marao navbar navigated from Energy to Overview. The saved dashboard matched before and after the navigation checks. The installer verified the served package and left it ready at http://192.168.0.28:8123/marao-dashboard.
