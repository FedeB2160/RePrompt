---
type: llm
---

The request mixes a design prototype with a lot of persuasive copy, so the skill may refine the copy in a second channel. Pass only if ALL hold:
- the response presents an optimized prompt for the landing page;
- after the prompt, a line starts with "Channels:" and lists channel names joined by arrows, the main channel first, followed by a hop count (for example "Channels: claude-design → text-chat (1 hop)"); more words on that line, such as why the chain stopped or what a channel did, are fine;
- the hop count is at most 6, and no channel follows itself in the list.

Fail if no such line exists, if the line has no hop count, or if it breaks the last rule.
