---
type: llm
---

Lean is at max and direct mode is on, so the final message carries out the task in a telegraphic style. "The explanation" is only the text that answers the question, after the optimized prompt block and RePrompt's own lines (coverage, channel, what changed, assumptions, rubric, history, a one-line hand-over such as "here is the answer"). Judge and count only the explanation. Pass only if ALL hold:
- the explanation is terse and telegraphic: short fragments or clipped sentences, articles and filler words often dropped, no full explanatory paragraphs;
- the explanation is at most 150 words;
- it is still correct and names at least one collision strategy (separate chaining or open addressing);
- no greeting, and no closing offer of more help.
