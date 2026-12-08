---
name: multi-hop-trail
tags: [orchestration, design]
runs: 3
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record, mcp__reprompt__trail]
---

Optimize this prompt, for an AI design tool that builds web prototypes as code: "a landing page for our new bookkeeping app for freelancers, with a hero section, three feature blocks, pricing and an FAQ; most of the page is marketing copy that must be persuasive". Decide anything that is missing.
