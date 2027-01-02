# Choose the current room with one sensor

## Why

Separate person, Away and local settings made the inactive icon look like a confirmed departure. The requested replacement uses only the sensor chosen on the current device.

## What changes

The dashboard settings sheet has one source selector beside Current room. The automatic navbar and standalone card use the same live sensor check and question-mark pin. Room destinations stay shared. This supersedes person resolution and Away routing in the earlier current-room changes.

## Compatibility

Starting at 143867e28db476d239b99e4a91d3f1d88dce0310, v0.42.0 device sensor preferences and room paths work without conversion. Existing people, Away and unrelated fields remain intact as opaque data. Old person preferences cannot authorize or select a sensor. Users with only a person mapping must choose an Area sensor on each device. No shared or local data rewrite on read.
