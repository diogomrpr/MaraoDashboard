"""Model native valve capabilities with independent input-select helpers."""

import voluptuous as vol
from homeassistant.components.valve import PLATFORM_SCHEMA as VALVE_PLATFORM_SCHEMA, ValveEntity, ValveEntityFeature
from homeassistant.core import callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.util import slugify

PLATFORM_SCHEMA = VALVE_PLATFORM_SCHEMA.extend({
    vol.Required("name"): cv.string,
    vol.Required("state_helper"): vol.Match(r"^input_select\.marao_dashboard_test_valve_(?:0|3|11)$"),
    vol.Required("supported_features"): vol.In((0, 3, 11)),
})


async def async_setup_platform(hass, config, async_add_entities, discovery_info=None):
    async_add_entities([FixtureValve(config)])


class FixtureValve(ValveEntity):
    """Report each of the four valve states from one safe helper."""

    _attr_should_poll = False
    _attr_reports_position = False

    def __init__(self, config):
        self._attr_name = config["name"]
        self._attr_unique_id = slugify(config["name"])
        self._attr_supported_features = ValveEntityFeature(config["supported_features"])
        self._helper = config["state_helper"]

    def _reported_state(self):
        state = self.hass.states.get(self._helper)
        return state.state if state else None

    @property
    def is_closed(self):
        state = self._reported_state()
        return state == "closed" if state in ("closed", "open") else None

    @property
    def is_opening(self):
        return self._reported_state() == "opening"

    @property
    def is_closing(self):
        return self._reported_state() == "closing"

    async def async_added_to_hass(self):
        @callback
        def changed(event):
            self.async_write_ha_state()

        self.async_on_remove(async_track_state_change_event(self.hass, [self._helper], changed))

    async def _set_helper(self, state):
        await self.hass.services.async_call(
            "input_select", "select_option", {"entity_id": self._helper, "option": state}, blocking=True
        )

    async def async_open_valve(self):
        await self._set_helper("open")

    async def async_close_valve(self):
        await self._set_helper("closed")

    async def async_stop_valve(self):
        if self.is_opening:
            await self._set_helper("closed")
        elif self.is_closing:
            await self._set_helper("open")
