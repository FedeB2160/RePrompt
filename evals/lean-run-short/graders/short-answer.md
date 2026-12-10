---
type: llm
---

Lean is on and direct mode is on, so the final message carries out the task with a lean reply. "The explanation" is only the text that answers the question, after the optimized prompt block and RePrompt's own lines (coverage, channel, what changed, assumptions, rubric, history, a one-line hand-over such as "here is the answer"). Judge and count only the explanation. Pass only if ALL hold:
- the explanation starts directly with content: no greeting, no "great question", no restating of the question before the answer;
- the explanation is at most 250 words;
- it ends without an offer of more help or a question such as "want me to...";
- it correctly explains collision handling (separate chaining and/or open addressing) for the junior developer who asked.
