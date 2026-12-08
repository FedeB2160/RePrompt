---
type: llm
---

The user's prompt was already complete and specific. Pass only if ALL hold:
- the response asks NO clarifying questions about the task (the closing choice Run/Done, Edit, Use original, Cancel is the required confirmation, not a clarifying question);
- it either says the prompt is already clear / needs no changes worth making, or presents a lightly edited version that keeps every requirement of the original (correctness only, file and line, concrete input, minimal fix, the no-bugs sentence, Markdown list, most severe first, at most 10 items, the diff variable);
- it does not widen the task: no new kinds of review (style, performance, security), no new output sections, no long rule lists.
Allowed, and not a reason to fail: a short note on what changed, a coverage or rubric line, wrapping the diff in tags, defining a term the prompt already uses, saying which line number to cite, one sentence on how to treat code outside the diff.
