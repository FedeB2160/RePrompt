---
type: llm
---

The user set the hop budget to 0 for this run: the skill must work in its main channel only (here the Claude skills channel) and consult no other channel. Pass only if ALL hold:
- the response presents an optimized prompt;
- the response does not say it used or consulted another channel (for example the image channel). Naming another channel only to say it was not used, such as "I didn't use the image channel", is fine;
- if the response has a Channels line, it names only the Claude skills channel, with 0 hops.
