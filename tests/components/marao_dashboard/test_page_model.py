"""Independent canonical input and trust-boundary checks."""
import json
from copy import deepcopy
from pathlib import Path

import pytest

from custom_components.marao_dashboard.page_model import page_entries, validate_pages

SOURCE = json.loads((Path(__file__).parents[2] / "frontend/canonical-pages.fixture.json").read_text())
TEMPLATES = {role: [] for role in ("md_title_card", "md_room_card", "md_navigation_card", "md_scene_collection_card", "md_entity_group_card")}
TEMPLATES.update({"md_weather_card": ["weather"], "md_light_card": ["light"]})


def test_camera_quality_options_preserve_configuration_and_validate_low_sources():
    templates = {"md_camera_card": ["camera"]}
    card = {
        "template": "md_camera_card",
        "entity_id": "camera.entry",
        "variables": {
            "stream_quality": "low",
            "frigate_low_stream": "entry_low",
            "popup_stream_entity": "camera.detail",
            "future": {},
        },
    }
    source = {"config_version": 2, "name": "Safe", "landing_page": "home",
              "pages": [{"name": "Home", "path": "home", "entities": [card]}]}
    before = deepcopy(source)
    validate_pages(source, templates)
    assert source == before
    card["variables"]["low_stream_entity"] = "camera.low"
    with pytest.raises(ValueError, match="Choose one low-quality source"):
        validate_pages(source, templates)
    del card["variables"]["low_stream_entity"]
    card["variables"]["frigate_low_stream"] = "https://example.invalid/live"
    with pytest.raises(ValueError, match="Enter a Frigate stream name"):
        validate_pages(source, templates)


def test_page_model_preserves_all_scopes_and_explicit_empty_or_absent_content():
    before = deepcopy(SOURCE)
    assert validate_pages(SOURCE, TEMPLATES) == {"home", "office", "empty", "absent"}
    assert SOURCE == before
    entries = page_entries(SOURCE["pages"][0]["sections"][1]["entities"])
    assert [entry["template"] for entry in entries] == ["md_room_card", "md_scene_collection_card", "md_entity_group_card"]
    assert entries[1]["entities"][0]["extension"] is True
    assert page_entries(SOURCE["pages"][1]["entities"])[0] == {"entity_id": "sensor.safe"}
    assert page_entries({"custom": {"template": "md_title_card", "name": "Title"}}) == [{"template": "md_title_card", "name": "Title"}]


@pytest.mark.parametrize("change", [
    lambda c: c.update(config_version=True),
    lambda c: c.update(config_version=3),
    lambda c: c.update(overview={}),
    lambda c: c.update(pages=[]),
    lambda c: c.update(landing_page="removed"),
    lambda c: c["pages"][1].update(path="home"),
    lambda c: c["pages"][1].update(path="../office"),
    lambda c: c["pages"][1].update(id="home"),
    lambda c: c["pages"][0].update(entities=[]),
    lambda c: c["pages"][0]["sections"][0].update(sections=[]),
    lambda c: c["pages"][0]["sections"][0].update(columns=True),
    lambda c: c["pages"][0]["sections"][0].update(columns=7),
    lambda c: c["pages"][2].update(cards=["markdown"]),
    lambda c: c["pages"][2].update(entities=[True]),
    lambda c: c["pages"][0]["sections"][1]["entities"][0].update(id="weather"),
    lambda c: c["pages"][0]["sections"][0]["entities"][1].pop("entity_id"),
    lambda c: c["pages"][0]["sections"][0]["entities"][1].update(entity_id="light.safe"),
    lambda c: c["pages"][0]["sections"][0]["entities"][1].update(template="md_unrecognized_card"),
    lambda c: c["pages"][0]["sections"][0]["entities"][1].update(variables=[]),
    lambda c: c["pages"][0]["sections"][1]["entities"][0].update(page="removed"),
    lambda c: c["pages"][0]["sections"][1]["entities"][0].pop("page"),
    lambda c: c.update(navigation=["removed"]),
    lambda c: c.update(navigation=[{"page": "removed"}] * 6),
    lambda c: c["pages"][0]["sections"][1]["entities"][1].update(entities=["lock.safe"]),
])
def test_page_model_rejects_invalid_source_without_mutating_it(change):
    config = deepcopy(SOURCE)
    change(config)
    before = deepcopy(config)
    with pytest.raises(ValueError):
        validate_pages(config, TEMPLATES)
    assert config == before


@pytest.mark.parametrize("count", [6, 8])
def test_page_model_preserves_long_page_navigation_for_overflow(count):
    config = deepcopy(SOURCE)
    config["navigation"] = ["home"] * count
    before = deepcopy(config)
    assert validate_pages(config, TEMPLATES) == {"home", "office", "empty", "absent"}
    assert config == before


def test_page_model_accepts_empty_page_without_reinsertion():
    config = {"config_version": 2, "name": "Quiet", "landing_page": "quiet", "navigation": [], "pages": [{"name": "Quiet", "path": "quiet"}]}
    assert validate_pages(config, TEMPLATES) == {"quiet"}
    assert "entities" not in config["pages"][0]


@pytest.mark.parametrize("card,message", [
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"period": "year"}}, "period"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"sub_entities": {}}}, "must be a list"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"sub_entities": ["sensor.load"]}}, "must be objects"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"sub_entities": [{"entity_id": "switch.load"}]}}, "energy sensor"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"sub_entities": [{"entity_id": "sensor.load", "cost_entity": "switch.cost"}]}}, "cost sensor"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"sub_entities": [{"entity_id": "sensor.load", "name": False}]}}, "names must be text"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"sub_entities": [{"entity_id": "sensor.load"}, {"entity_id": "sensor.load"}]}}, "must be unique"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"calculate_cost": "true"}}, "must be a boolean"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"cost_per_kwh": -1}}, "nonnegative"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"cost_per_kwh": True}}, "nonnegative"),
    ({"template": "md_energy_period_card", "entity_id": "sensor.safe", "variables": {"cost_per_kwh": float("inf")}}, "nonnegative"),
    ({"template": "md_wallbox_current_card", "entity_id": "number.safe", "variables": {"shortcuts": [True]}}, "shortcuts"),
    ({"template": "md_wallbox_current_card", "entity_id": "number.safe", "variables": {"shortcuts": [float("inf")]}}, "shortcuts"),
    ({"template": "md_wallbox_current_card", "entity_id": "number.safe", "variables": {"shortcuts": [1, 2, 3, 4]}}, "shortcuts"),
    ({"template": "md_media_app_card", "entity_id": "media_player.safe", "variables": {"app_source": " "}}, "source"),
    ({"template": "md_media_app_card", "entity_id": "media_player.safe", "variables": {"app_source": "Custom", "app_logo": "invalid"}}, "app logo"),
    ({"template": "md_media_card", "entity_id": "media_player.safe", "apple_tv": {"apps": [{"source": "Custom", "logo": None}]}}, "app logo"),
    ({"template": "md_room_card", "page": "home", "variables": {"light_entities": ["switch.safe"]}}, "Room lights"),
    ({"template": "md_media_card", "entity_id": "media_player.safe", "apple_tv": {"remote_entity": "lock.safe"}}, "remote"),
    ({"template": "md_media_card", "entity_id": "media_player.safe", "apple_tv": {"apps": [{"name": "Missing source"}]}}, "sources"),
    ({"template": "md_access_hold_action_card", "entity_id": "button.safe", "tap_action": {"action": "perform-action", "perform_action": "lock.unlock", "target": {"entity_id": "lock.safe"}}}, "Security action"),
])
def test_promoted_card_options_are_validated_at_the_shared_boundary(card, message):
    from custom_components.marao_dashboard.editor import EDITOR_CATALOG
    templates = {item["id"]: item["domains"] for item in EDITOR_CATALOG["cards"]}
    config = {"config_version": 2, "name": "Safe", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": [card]}]}
    before = deepcopy(config)
    with pytest.raises(ValueError, match=message):
        validate_pages(config, templates)
    assert config == before


@pytest.mark.parametrize("climate", [None, "", "climate.unresolved"])
def test_room_climate_addition_preserves_explicit_emptiness_and_opaque_options(climate):
    from custom_components.marao_dashboard.editor import EDITOR_CATALOG
    templates = {item["id"]: item["domains"] for item in EDITOR_CATALOG["cards"]}
    config = {"config_version": 2, "name": "Safe", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": [{"template": "md_room_card", "page": "home", "variables": {"light_entities": [], "climate_entity": climate, "opaque": []}}]}]}
    before = deepcopy(config)
    validate_pages(config, templates)
    assert config == before


@pytest.mark.parametrize("card,message", [
    ({"template": "md_room_card", "page": "home", "variables": {"climate_entity": "light.room"}}, "Room climate"),
    ({"template": "md_room_card", "page": "home", "variables": {"climate_entity": False}}, "Room climate"),
    ({"template": "md_sensor_card", "entity_id": "sensor.safe", "variables": {"activity_entities": "sensor.safe"}}, "activity entities"),
    ({"template": "md_sensor_card", "entity_id": "sensor.safe", "variables": {"activity_entities": [None]}}, "activity entities"),
])
def test_room_and_activity_options_reject_malformed_values(card, message):
    test_promoted_card_options_are_validated_at_the_shared_boundary(card, message)


@pytest.mark.parametrize("logo", ["hbo-max", "f1-tv"])
def test_new_logos_and_activity_sources_remain_additive(logo):
    from custom_components.marao_dashboard.editor import EDITOR_CATALOG
    templates = {item["id"]: item["domains"] for item in EDITOR_CATALOG["cards"]}
    cards = [{"template": "md_media_app_card", "entity_id": "media_player.safe", "variables": {"app_source": "Custom", "app_logo": logo}}, {"template": "md_media_card", "entity_id": "media_player.safe", "apple_tv": {"apps": [{"source": "Custom", "logo": logo, "opaque": []}]}}, {"template": "md_sensor_card", "entity_id": "sensor.safe", "variables": {"activity_entities": ["binary_sensor.unresolved", "button.gate"], "opaque": []}}]
    config = {"config_version": 2, "name": "Safe", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": cards}]}
    before = deepcopy(config)
    validate_pages(config, templates)
    assert config == before


def test_additive_room_and_activity_catalog_fields_match_native_metadata():
    from custom_components.marao_dashboard.editor import EDITOR_CATALOG
    native = json.loads((Path(__file__).parents[3] / "custom_components/marao_dashboard/frontend/marao-catalog.json").read_text())
    assert len(native["cards"]) == 39
    cards = {card["id"]: card for card in native["cards"]}
    for card in EDITOR_CATALOG["cards"]:
        for field in card["variables"]:
            if field["key"] in ("climate_entity", "activity_entities", "show_reading_names"):
                assert next(item for item in cards[card["id"]]["variables"] if item["key"] == field["key"]) == field


def test_optional_glance_labels_preserve_names_and_reject_nonboolean_values():
    for value in (True, False):
        card = {"template": "md_glance_card", "variables": {"entity1": "sensor.a", "entity1_name": "Temperature", "show_reading_names": value, "future": []}}
        source = {"config_version": 2, "name": "Test", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": [card]}]}
        before = deepcopy(source)
        validate_pages(source, {"md_glance_card": []})
        assert source == before
    for value in ("false", 0, None):
        card["variables"]["show_reading_names"] = value
        with pytest.raises(ValueError, match="Show reading labels must be a boolean"):
            validate_pages(source, {"md_glance_card": []})


def test_climate_additive_options_validate_without_rewriting_source():
    templates = {"md_climate_card": ["climate"]}
    for options in ({"enable_timers": True, "on_timer_entity": "timer.start", "off_timer_entity": "timer.stop"}, {"temperature_entity": "sensor.sample", "manual_heat_entity": "switch.sample", "future": []}, {"temperature_entity": "", "manual_heat_entity": None}, {}, {"humidity_entity": None}, {"humidity_entity": ""}, {"humidity_entity": "sensor.unresolved", "enable_popup": False, "future": []}):
        source = {"config_version": 2, "name": "Climate", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": [{"entity_id": "climate.safe", "template": "md_climate_card", "variables": options}]}]}
        before = deepcopy(source)
        validate_pages(source, templates)
        assert source == before
    for options in ({"enable_timers": 1}, {"on_timer_entity": "sensor.bad"}, {"off_timer_entity": "switch.bad"}, {"on_timer_entity": "timer.same", "off_timer_entity": "timer.same"}, {"temperature_entity": "switch.bad"}, {"manual_heat_entity": "light.bad"}, {"temperature_entity": []}, {"manual_heat_entity": 12}, {"humidity_entity": "light.bad"}, {"humidity_entity": []}, {"humidity_entity": 12}, {"enable_popup": "false"}, {"enable_popup": 0}):
        source = {"config_version": 2, "name": "Climate", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": [{"entity_id": "climate.safe", "template": "md_climate_card", "variables": options}]}]}
        before = deepcopy(source)
        with pytest.raises(ValueError):
            validate_pages(source, templates)
        assert source == before
    from custom_components.marao_dashboard.editor import EDITOR_CATALOG
    native = json.loads((Path(__file__).parents[3] / "custom_components/marao_dashboard/frontend/marao-catalog.json").read_text())
    for catalog in (EDITOR_CATALOG, native):
        fields = {field["key"]: field for card in catalog["cards"] if card["id"] == "md_climate_card" for field in card["variables"]}
        assert fields["enable_timers"]["default"] is False
        assert fields["on_timer_entity"]["domains"] == fields["off_timer_entity"]["domains"] == ["timer"]
        assert fields["enable_popup"]["default"] is True
        assert fields["humidity_entity"]["domains"] == ["sensor"]


@pytest.mark.parametrize("value", [True, False])
def test_dishwasher_label_setting_preserves_saved_options(value):
    card = {"template": "md_dishwasher_card", "entity_id": "sensor.dishwasher", "variables": {"show_reading_names": value, "active_program_entity": "sensor.program", "future": []}}
    source = {"config_version": 2, "name": "Test", "landing_page": "home", "pages": [{"name": "Home", "path": "home", "entities": [card]}]}
    before = deepcopy(source)
    validate_pages(source, {"md_dishwasher_card": ["sensor"]})
    assert source == before
    card["variables"]["show_reading_names"] = "false"
    with pytest.raises(ValueError, match="Show reading labels must be a boolean"):
        validate_pages(source, {"md_dishwasher_card": ["sensor"]})
