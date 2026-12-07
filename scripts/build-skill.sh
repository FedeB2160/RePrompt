#!/usr/bin/env sh
# Build dist/reprompt.skill: a zip of the committed skills/reprompt folder,
# for Claude Desktop and claude.ai (Settings > Capabilities > Skills).
# Uses git archive, so only committed files are packed.
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist
git archive --format=zip -o dist/reprompt.skill HEAD:skills reprompt
echo "Built dist/reprompt.skill"
