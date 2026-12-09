---
name: lean-export-text
tags: [lean, export, no-questions]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record, mcp__reprompt__trail]
---

RePrompt settings for this run: lean on.

Write me a prompt I can paste into ChatGPT. It should explain to my sales team (12 people, none of them technical) how lead scoring works in our new CRM: every lead gets 0–100 points from company size, website visits and email replies, and leads above 70 go to sales the same day. You decide the rest.
