---
title: Navigation and current room
description: Configure destinations and choose an Area sensor on each device.
---

Marao's floating navbar stays in one row and leaves room for the phone's safe area. When destinations do not fit, **More destinations** opens a vertical menu. Saved destinations remain reachable in their configured order.

Swipe left across the floating bar for the next configured page or right for the previous one. The order includes pages under **More destinations** and stops at either end. The current-room shortcut and popup links remain available by tap.

Configure navigation once in dashboard settings. Administrators can hold the bar for two seconds, then choose **Maintenance → Edit dashboard** or **Clear cache and refresh**. A two-second hold refreshes the frontend directly for regular users. Short taps navigate. [Dashboard settings](../../start/dashboard/)

The main-page shortcuts are off by default. To place either shortcut above the cards, open **Marao settings** from the hold menu, turn on **Show cache reset button** or **Show editor button** under **Dashboard shortcuts**, and save. The edit shortcut requires administrator access and an available editor.

## Follow the current room

1. On the phone or tablet, hold the floating bar for two seconds and open **Marao settings → Current room**.
2. Turn on **Show current room** and choose the phone or tablet’s **Area** entity under **Area sensor for this device**. The choice takes effect immediately in this app or browser.
3. Under **Rooms and pages**, match each Home Assistant area to an existing page in this dashboard. **Save** shares the switch and room pages with everyone using the dashboard.

Only sensors reporting a usable current `area_id` appear in the picker. Choose the device’s current Area reading. Distance, scanner, floor and unavailable readings cannot supply a room. Marao does not use a person, a Home/Away status or an iOS location setting to choose the page.

The shared example below belongs inside `marao.navbar`. The selected sensor stays on the device.

```yaml
current_room:
  enabled: true
  rooms:
    living_room:
      path: /marao-dashboard/living-room
    kitchen:
      path: /marao-dashboard/kitchen
```

The first shortcut shows the mapped page’s name and icon. As you move, the shortcut follows the sensor. Tap it to open the page. A question-mark pin means the shortcut has no usable destination. On very narrow screens, find the shortcut under **More destinations**.

## Where the selection is saved

Choose a sensor separately in each browser or Companion app, even if they use the same Home Assistant account. Marao keeps the choice for this server address, dashboard and account while local storage survives. Clearing the picker leaves the shortcut unconfigured. If storage is unavailable, settings explain that the choice lasts until reload.

If you used person tracking in an earlier version, choose the Area sensor once on each device. Marao ignores the old person and Away fields. Existing direct sensor choices still work. A lost signal leaves the choice in place so the shortcut can recover.
