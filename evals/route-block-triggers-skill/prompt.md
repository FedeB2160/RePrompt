---
name: route-block-triggers-skill
tags: [routing]
runs: 3
max_turns: 25
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, mcp__reprompt__settings, mcp__reprompt__record]
---

Write a function that validates Italian tax codes (codice fiscale).

<reprompt-route mode="auto">
RePrompt Auto is on. Before acting on the user's message above, invoke the reprompt:reprompt skill on it and follow the skill.
If the message answers a question RePrompt asked earlier in this conversation, continue that flow instead of starting a new one.
If the message is not a request (an acknowledgement, an answer to your own question), act on it normally.
</reprompt-route>
