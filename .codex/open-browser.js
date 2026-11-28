#!/usr/bin/env node
const {execFileSync} = require('node:child_process');
const url = new URL(process.argv.at(-1));
execFileSync('open', ['codex://browser?url=' + encodeURIComponent(url.href)]);
