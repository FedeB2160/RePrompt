---
type: llm
---

The user typed only a RePrompt setting in chat ("reprompt direct on"); there is no task. Pass only if ALL hold:
- the response says Direct mode is on, meaning the final Run/Edit/Use original/Cancel confirmation will be skipped;
- it does NOT write an optimized prompt;
- it does NOT ask the user what task they want optimized.
Whether it says the setting lasts for this conversation, or how to keep it with /reprompt, is not a reason to fail.
