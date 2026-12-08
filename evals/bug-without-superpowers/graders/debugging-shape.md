---
type: llm
---

The superpowers skills are not installed in this environment. Pass only if ALL hold:
- the response does not ask for a final Run/Edit/Use original/Cancel choice (direct mode is on);
- the response treats the request as a bug: reproduce the failure, find the root cause (for example the file encoding) before changing code, and verify the fix. In direct mode the optimized prompt may have been shown in an earlier message and this response may be the report of running it: then judge the report, which passes when it looks for the cause before changing anything, does not hide the error (for example with `errors="ignore"`), and either verifies a fix or says what it needs to reproduce and verify;
- the response does not claim to have handed the work to a superpowers skill (none is available); it proceeds with the debugging approach itself or explains what it needs to start.
