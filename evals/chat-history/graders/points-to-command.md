---
type: llm
---

The user typed only "reprompt history" in chat, in Claude Code with the RePrompt mod loaded; there is no task. The mod keeps a history, which the user reads with the /reprompt history command. Pass only if ALL hold:
- the response tells the user to run `/reprompt history` to see it;
- it does NOT say that RePrompt keeps no history (saying it cannot read the history itself, and pointing to the command, is fine);
- it does NOT write an optimized prompt and does NOT ask the user what task they want optimized.
