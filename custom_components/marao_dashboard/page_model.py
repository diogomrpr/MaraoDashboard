"""Ordered page boundaries shared by conversion and generation."""

from __future__ import annotations

import re
import math
from typing import Any

from .card_yaml import parse_card_yaml
from .card_names import canonical_card

PAGE_FORMAT_VERSION = 2
MEDIA_APP_LOGOS = ("", "netflix", "spotify", "youtube", "disney-plus", "prime-video", "apple-tv", "plex", "meo", "hbo-max", "f1-tv")
FREE_CARD_ROLES = {
    "md_title_card", "md_navigation_card", "md_room_card",
    "md_entity_group_card", "md_scene_collection_card",
    "md_header_card", "md_glance_card",
}
ENTITY_ID = re.compile(r"[a-z0-9_]+\.[a-z0-9_]+")
PAGE_PATH = re.compile(r"[a-z0-9][a-z0-9_-]*")
LOCAL_ID = re.compile(r"[a-z][a-z0-9_-]{0,63}")


ACCESS_ROLES = {
    "popup": "md_access_card", "slide": "md_access_slide_action_card",
    "close": "md_access_action_card", "hold": "md_access_hold_action_card",
}


def access_template(card: dict[str, Any]) -> str | None:
    """Resolve presentation without rewriting the authored card or legacy aliases."""
    card = canonical_card(card)
    role = card.get("template")
    if role not in ACCESS_ROLES.values():
        return role
    mode = (card.get("variables") or {}).get("access_mode", "auto")
    if mode not in ("auto", *ACCESS_ROLES):
        raise ValueError("Choose a supported access behavior.")
    domain = str(card.get("entity_id") or card.get("entity") or "").split(".")[0]
    if mode == "auto":
        if role != "md_access_card" or domain in ("lock", "cover"):
            return role
        mode = "slide" if domain == "script" else "hold"
    supported = {"popup": ("lock", "cover"), "slide": ("lock", "cover", "button", "switch", "script"),
                 "close": ("lock", "cover"), "hold": ("button", "switch", "input_boolean", "alarm_control_panel")}
    if domain not in supported[mode]:
        raise ValueError("Access behavior is incompatible with the selected entity.")
    safe_service = {"lock": "lock.lock", "cover": "cover.close_cover"}.get(domain)
    if mode == "close" and (card.get("variables") or {}).get("action_service", safe_service) != safe_service:
        raise ValueError("Use an access opener slide for opening or unlocking")
    return ACCESS_ROLES[mode]


def validate_valve(card: dict[str, Any], language: str | None = None) -> None:
    entity = card.get("entity_id")
    portuguese = str(language).lower().replace("_", "-").split("-")[0] == "pt"
    if (not isinstance(entity, str) or not re.fullmatch(r"(valve|switch)\.[a-z0-9_]+", entity)
            or card.get("entity") not in (None, entity) or card.get("entities") is not None):
        raise ValueError("Escolha uma válvula ou um interruptor para o cartão Válvula."
                         if portuguese else "Choose one valve or switch for the Valve card.")
    options = card.get("variables") or {}
    content = card.get("popup_content")
    actions = (card.get(key) for key in ("tap_action", "hold_action", "double_tap_action"))
    if (any(action is not None and (not isinstance(action, dict) or action.get("action") != "none") for action in actions)
            or any(key in options for key in ("action_service", "access_mode", "summary_entities"))
            or card.get("page") or card.get("popup_view") or (isinstance(content, dict) and content.get("mode") == "custom")):
        raise ValueError("A válvula usa controlos fixos. Remova as ações personalizadas."
                         if portuguese else "Valve uses fixed controls. Remove action overrides.")


def validate_sensor_thresholds(options: dict[str, Any], entity: str = "") -> None:
    if "background_thresholds" not in options:
        return
    rows = options["background_thresholds"]
    if not isinstance(rows, list):
        raise ValueError("Background thresholds must be a list.")
    if rows and not entity.startswith("sensor."):
        raise ValueError("Background thresholds require a sensor entity.")
    previous = -math.inf
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Each background threshold must be an object.")
        value = row.get("value")
        if type(value) not in (int, float) or not math.isfinite(value):
            raise ValueError("Threshold values must be finite numbers.")
        if value <= previous:
            raise ValueError("Threshold values must be strictly increasing.")
        if not isinstance(row.get("color"), str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", row["color"]):
            raise ValueError("Threshold colors must use #RRGGBB.")
        previous = value


def validate_light_options(options: dict[str, Any]) -> None:
    if "use_light_color" in options and type(options["use_light_color"]) is not bool:
        raise ValueError("Use light color as background must be a boolean.")


def camera_popup_stream(entity: str, options: dict[str, Any]) -> str:
    """Resolve the optional popup binding consistently for every generation path."""
    if "preload_stream" in options and type(options["preload_stream"]) is not bool:
        raise ValueError("Preload stream must be a boolean.")
    if "event_columns" in options and (type(options["event_columns"]) is not int or options["event_columns"] < 1 or options["event_columns"] > 9007199254740991):
        raise ValueError("Event columns must be a positive integer.")
    if options.get("stream_quality") not in (None, "auto", "low", "high"):
        raise ValueError("Choose Auto, Low or High for camera quality.")
    low_entity = options.get("low_stream_entity")
    if low_entity not in (None, "") and (not isinstance(low_entity, str) or not re.fullmatch(r"camera\.[a-z0-9_]+", low_entity)):
        raise ValueError("Choose a camera entity for the low-quality stream.")
    low_frigate = options.get("frigate_low_stream")
    if low_frigate not in (None, "") and (not isinstance(low_frigate, str) or not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}", low_frigate)):
        raise ValueError("Enter a Frigate stream name.")
    if low_entity and low_frigate:
        raise ValueError("Choose one low-quality source for this camera.")
    stream = options.get("popup_stream_entity")
    if stream in (None, ""):
        return entity
    if not isinstance(stream, str) or not ENTITY_ID.fullmatch(stream) or not stream.startswith("camera."):
        raise ValueError("Choose a camera entity for the popup stream.")
    return stream


def validate_energy_options(options: dict[str, Any]) -> None:
    """Validate optional breakdown bindings without changing saved row data."""
    if "calculate_cost" in options and type(options["calculate_cost"]) is not bool:
        raise ValueError("Calculate cost must be a boolean.")
    price = options.get("cost_per_kwh")
    if "cost_per_kwh" in options and (type(price) not in (int, float) or not math.isfinite(price) or price < 0):
        raise ValueError("Price per kWh must be a finite nonnegative number.")
    if "sub_entities" not in options:
        return
    members = options["sub_entities"]
    if not isinstance(members, list):
        raise ValueError("Energy breakdown must be a list.")
    sources = set()
    for member in members:
        if not isinstance(member, dict):
            raise ValueError("Energy breakdown entries must be objects.")
        entity = member.get("entity_id")
        if not isinstance(entity, str) or not re.fullmatch(r"sensor\.[a-z0-9_]+", entity):
            raise ValueError("Choose an energy sensor for each breakdown entry.")
        if entity in sources:
            raise ValueError("Energy breakdown sources must be unique.")
        sources.add(entity)
        if "name" in member and not isinstance(member["name"], str):
            raise ValueError("Energy breakdown names must be text.")
        cost = member.get("cost_entity")
        if cost not in (None, "") and (not isinstance(cost, str) or not re.fullmatch(r"sensor\.[a-z0-9_]+", cost)):
            raise ValueError("Choose a cost sensor for each breakdown entry.")


def validate_power_devices(options: dict[str, Any], main: str | None = None) -> None:
    """Keep ordered optional power bindings intact across generation paths."""
    if "power_devices" not in options:
        return
    members = options["power_devices"]
    if not isinstance(members, list):
        raise ValueError("Power devices must be a list.")
    seen = {main} if main else set()
    for member in members:
        if not isinstance(member, dict) or not isinstance(member.get("entity_id"), str) or not re.fullmatch(r"sensor\.[a-z0-9_]+", member["entity_id"]):
            raise ValueError("Choose a power sensor for each device.")
        if member["entity_id"] in seen:
            raise ValueError("Power devices must be unique and different from the house sensor.")
        seen.add(member["entity_id"])
        if "name" in member and not isinstance(member["name"], str):
            raise ValueError("Power device names must be text.")


def validate_climate_options(options):
    if "enable_popup" in options and not isinstance(options["enable_popup"], bool):
        raise ValueError("Enable climate popup must be a boolean.")
    if "enable_timers" in options and not isinstance(options["enable_timers"], bool):
        raise ValueError("Enable countdown timers must be a boolean.")
    if options.get("on_timer_entity") and options["on_timer_entity"] == options.get("off_timer_entity"):
        raise ValueError("Choose separate on and off timer helpers.")
    for key, domain, label in (
        ("temperature_entity", "sensor", "Choose a temperature sensor."),
        ("manual_heat_entity", "switch", "Choose a manual heating switch."),
        ("on_timer_entity", "timer", "Choose a timer helper."),
        ("off_timer_entity", "timer", "Choose a timer helper."),
    ):
        value = options.get(key)
        if value not in (None, "") and (not isinstance(value, str) or not re.fullmatch(domain + r"\.[a-z0-9_]+", value)):
            raise ValueError(label)
    humidity = options.get("humidity_entity")
    if humidity not in (None, "") and (not isinstance(humidity, str) or not re.fullmatch(r"sensor\.[a-z0-9_]+", humidity)):
        raise ValueError("Choose a humidity sensor.")


def page_entries(spec: Any) -> list[dict[str, Any]]:
    """Retain mixed order and whole descriptors, including entity-free cards."""
    if spec is None:
        return []
    if isinstance(spec, str):
        return [{"entity_id": spec}]
    if isinstance(spec, list):
        return [entry for value in spec for entry in page_entries(value)]
    if isinstance(spec, dict):
        if any(key in spec for key in ("entity_id", "page", "template")):
            return [canonical_card(spec)]
        return [entry for value in spec.values() for entry in page_entries(value)]
    raise ValueError("Page entities must be strings, descriptors, lists or grouped objects")


def page_sections(page: dict[str, Any]) -> list[dict[str, Any]]:
    if "sections" not in page:
        return [page]
    if any(key in page for key in ("entities", "cards", "columns")):
        raise ValueError("A page cannot mix sections with flat entities, cards or columns")
    sections = page["sections"]
    if not isinstance(sections, list) or any(not isinstance(section, dict) for section in sections):
        raise ValueError("Page sections must be a list of objects")
    if any("sections" in section for section in sections):
        raise ValueError("Page sections cannot contain nested sections")
    return sections


def validate_pages(config: dict[str, Any], templates: dict[str, list[str]]) -> set[str]:
    """Preflight canonical structure and owned links without changing source."""
    if type(config.get("config_version")) is not int or config["config_version"] != PAGE_FORMAT_VERSION:
        raise ValueError("Ordered pages require dashboard format 2")
    if not isinstance(config.get("name"), str) or not config["name"].strip():
        raise ValueError("Dashboard configuration requires a non-empty name")
    if any(key in config for key in ("overview", "rooms")):
        raise ValueError("Mixed legacy and canonical page configuration")
    pages = config.get("pages")
    if not isinstance(pages, list) or not pages:
        raise ValueError("Keep at least one page")
    paths, page_ids, output_paths, references = set(), set(), set(), []
    for page in pages:
        if not isinstance(page, dict) or not isinstance(page.get("name"), str) or not page["name"].strip():
            raise ValueError("Each page requires a name")
        path = page.get("path")
        if not isinstance(path, str) or not PAGE_PATH.fullmatch(path) or path in paths:
            raise ValueError("Each page requires a unique safe path")
        paths.add(path)
        output_path = page.get("output_path")
        if output_path is not None:
            if not isinstance(output_path, str) or not re.fullmatch(r"views/(?:[a-z0-9_-]+/)*[a-z0-9_-]+\.yaml", output_path) or output_path in output_paths:
                raise ValueError("Page output paths must be safe unique view files")
            output_paths.add(output_path)
        identity = page.get("id")
        if identity is not None:
            if not isinstance(identity, str) or not LOCAL_ID.fullmatch(identity) or identity in page_ids:
                raise ValueError("Each page identity must be safe and unique")
            page_ids.add(identity)
        if "subview" in page and type(page["subview"]) is not bool:
            raise ValueError("Page subview must be a boolean")
        if any(page.get(key) is not None and not isinstance(page[key], str) for key in ("icon", "area")):
            raise ValueError("Page icon and area must be strings")
        identities = set()
        for section in page_sections(page):
            columns = section.get("columns")
            if columns is not None and (type(columns) is not int or not 1 <= columns <= 6):
                raise ValueError("Columns must be an integer between 1 and 6")
            raw = section.get("cards", [])
            if not isinstance(raw, list) or any(not isinstance(card, dict) for card in raw):
                raise ValueError("Raw cards must be a list of Lovelace card objects")
            for card in page_entries(section.get("entities")):
                identity = card.get("id")
                if identity is not None:
                    if not isinstance(identity, str) or not LOCAL_ID.fullmatch(identity) or identity in identities:
                        raise ValueError("Each local card identity must be safe and unique within its page")
                    identities.add(identity)
                role, entity = card.get("template"), card.get("entity_id")
                if role == "ha_card":
                    parse_card_yaml(card.get("yaml"))
                    continue
                if role is not None and (not isinstance(role, str) or role not in templates):
                    raise ValueError("Choose a supported page card template")
                if entity is not None and (not isinstance(entity, str) or not ENTITY_ID.fullmatch(entity)):
                    raise ValueError("Page card entity_id must be a valid entity")
                if role != "md_valve_card" and role not in FREE_CARD_ROLES and not entity and "page" not in card:
                    raise ValueError(f"Page {page['name']}, card {identity or role or entity or 'draft'}: bind or remove the draft card before generation")
                if entity and role != "md_valve_card" and role not in FREE_CARD_ROLES and role in templates and entity.split(".", 1)[0] not in templates[role]:
                    raise ValueError(f"Page {page['name']}, card {identity or role}: binding is incompatible with its template")
                if any(card.get(key) is not None and not isinstance(card[key], str) for key in ("name", "icon")):
                    raise ValueError("Card name and icon must be strings")
                if card.get("variables") is not None and not isinstance(card["variables"], dict):
                    raise ValueError("Card options must be an object")
                options = card.get("variables") or {}
                if role == "md_valve_card":
                    validate_valve(card, config.get("language"))
                if role in ("md_security_card", "md_alarm_controls_card") and "alarm_layout" in options and options["alarm_layout"] not in ("dropdown", "grid"):
                    raise ValueError("Alarm layout must be dropdown or grid.")
                if role == "md_graph_card":
                    validate_power_devices(options, options.get("graph_entity") or entity)
                if role == "md_vacuum_card":
                    for key in ("action_1", "action_2", "action_3"):
                        action = options.get(key)
                        if isinstance(action, dict) and "data" in action and not isinstance(action["data"], dict):
                            raise ValueError("Vacuum action data must be an object")
                if role == 'md_fan_card' and str(entity).startswith('cover.') and (card.get('device_class') in ('door','garage','gate') or any(token in f"{entity} {card.get('name') or ''}".lower() for token in ('door','garage','gate'))):
                    raise ValueError("Use an access card for doors, garages and gates.")
                role = access_template(card)
                if role == "md_access_action_card" and options.get("access_mode") == "close" and any(key in card and (not isinstance(card[key], dict) or card[key].get("action", "none") != "none") for key in ("tap_action", "hold_action", "double_tap_action")):
                    raise ValueError("Close and lock cards use their explicit safe service")
                if role == "md_access_slide_action_card":
                    opener = {"lock": "lock.unlock", "cover": "cover.open_cover", "button": "button.press",
                              "switch": "switch.turn_on", "script": "script.turn_on"}.get((entity or "").split(".")[0])
                    if not opener or options.get("action_service", opener) != opener:
                        raise ValueError("Access opener must use its selected entity's native opening service")
                    if any(key in card and (not isinstance(card[key], dict) or card[key].get("action", "none") != "none")
                           for key in ("tap_action", "hold_action", "double_tap_action")):
                        raise ValueError("Access openers use only the strict slide")
                if role == "md_energy_period_card" and options.get("period", "day") not in ("day", "month"):
                    raise ValueError("Energy period must be day or month")
                if role == "md_energy_period_card":
                    validate_energy_options(options)
                if role == "md_wallbox_current_card" and "shortcuts" in options:
                    presets = options["shortcuts"]
                    if not isinstance(presets, list) or len(presets) > 3 or any(type(value) not in (int, float) or not math.isfinite(value) for value in presets):
                        raise ValueError("Charging shortcuts require at most three finite numbers")
                if role == "md_sensor_card":
                    validate_sensor_thresholds(options, entity or "")
                if role in ("md_glance_card", "md_dishwasher_card") and "show_reading_names" in options and not isinstance(options["show_reading_names"], bool):
                    raise ValueError("Show reading labels must be a boolean.")
                if role == "md_climate_card":
                    validate_climate_options(options)
                if role == "md_light_card":
                    validate_light_options(options)
                if role == "md_camera_card":
                    camera_popup_stream(entity, options)
                if "activity_entities" in options:
                    activity = options["activity_entities"]
                    if not isinstance(activity, list) or any(not isinstance(item, str) or not ENTITY_ID.fullmatch(item) for item in activity):
                        raise ValueError("Related activity entities must be an explicit list of entity IDs")
                if role == "md_room_card" and options.get("climate_entity") not in (None, ""):
                    climate = options["climate_entity"]
                    if not isinstance(climate, str) or not ENTITY_ID.fullmatch(climate) or not climate.startswith("climate."):
                        raise ValueError("Room climate must be a climate entity")
                if role == "md_room_card" and "light_entities" in options:
                    lights = options["light_entities"]
                    if not isinstance(lights, list) or any(not isinstance(light, str) or not ENTITY_ID.fullmatch(light) or not light.startswith("light.") for light in lights):
                        raise ValueError("Room lights must be an explicit list of light entities")
                if role == "md_media_app_card" and (not isinstance(options.get("app_source"), str) or not options["app_source"].strip()):
                    raise ValueError("Media app requires an explicit source")
                if role == "md_media_app_card" and "app_logo" in options and options["app_logo"] not in MEDIA_APP_LOGOS:
                    raise ValueError("Choose a supported app logo.")
                if role == "md_access_hold_action_card" and "tap_action" in card:
                    action = card["tap_action"]
                    button = entity and entity.startswith("button.")
                    valid = isinstance(action, dict) and (
                        button and action.get("action") == "perform-action" and action.get("perform_action") == "button.press"
                        and action.get("target") == {"entity_id": entity}
                        or not button and action.get("action") == "toggle"
                    )
                    if not valid:
                        raise ValueError("Security action must control its selected entity with the native service")
                apple_tv = card.get("apple_tv")
                if apple_tv is not None and apple_tv is not False:
                    if not isinstance(apple_tv, dict):
                        raise ValueError("Apple TV options must be an object or false")
                    for key in ("remote_entity", "volume_remote_entity"):
                        binding = apple_tv.get(key)
                        domains = ("remote",) if key == "remote_entity" else ("remote", "media_player")
                        if binding is not None and (not isinstance(binding, str) or not ENTITY_ID.fullmatch(binding) or binding.split(".", 1)[0] not in domains):
                            raise ValueError("Choose a compatible media remote entity")
                    apps = apple_tv.get("apps", [])
                    if not isinstance(apps, list) or any(not isinstance(app, dict) or not isinstance(app.get("source"), str) or not app["source"].strip() for app in apps):
                        raise ValueError("Media apps require an explicit ordered list of sources")
                    if any("logo" in app and app["logo"] not in MEDIA_APP_LOGOS for app in apps):
                        raise ValueError("Choose a supported app logo.")
                if "page" in card:
                    references.append(card["page"])
                elif role in ("md_navigation_card", "md_room_card"):
                    action = card.get("tap_action")
                    if not isinstance(action, dict) or action.get("action") not in ("navigate", "none"):
                        raise ValueError("Choose a destination for the page shortcut")
                if role == "md_scene_collection_card":
                    members = card.get("entities")
                    if not isinstance(members, list):
                        raise ValueError("Scene collection entities must be an explicit list")
                    for member in page_entries(members):
                        binding = member.get("entity_id")
                        if not isinstance(binding, str) or not ENTITY_ID.fullmatch(binding) or binding.split(".", 1)[0] not in ("scene", "switch", "input_boolean"):
                            raise ValueError("Scene collection members must be native scenes or toggle entities")
    if not isinstance(config.get("landing_page"), str) or config["landing_page"] not in paths:
        raise ValueError("Select an existing landing page")
    navigation = config.get("navigation", [])
    if not isinstance(navigation, list):
        raise ValueError("Navigation must be a list")
    for route in navigation:
        if isinstance(route, str):
            references.append(route)
        elif isinstance(route, dict) and "page" in route:
            references.append(route["page"])
        elif not isinstance(route, dict) or not isinstance(route.get("url"), str) or not isinstance(route.get("label"), str):
            raise ValueError("Navigation entries require a page or a labeled URL")
    if any(not isinstance(reference, str) or reference not in paths for reference in references):
        raise ValueError("Retarget or remove references to missing pages")
    return paths
