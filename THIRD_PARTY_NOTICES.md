# Third-party notices

RePrompt is released under the MIT License (see `LICENSE`). It builds on the work below.

## superpowers

- Project: https://github.com/obra/superpowers
- License: MIT
- Used for: the brainstorming-style intake method, verification before completion, the method for testing skills with pressure scenarios, and the plugin and marketplace layout. Some passages of the RePrompt skill adapt its text.

```
MIT License

Copyright (c) 2025 Jesse Vincent

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## prompt-optimizer

- Project: https://github.com/linshenkx/prompt-optimizer
- License: AGPL-3.0
- Used for: ideas only. RePrompt reimplements, in its own words and code, these feature ideas: separate optimization of user prompts and system prompts, iteration on an optimized prompt from feedback, comparison of original and optimized prompts, evaluation with a short rubric, version history, and `{{variables}}` in recurring prompts. No text, template or code from prompt-optimizer is included in RePrompt.

## caveman

- Project: https://github.com/JuliusBrussee/caveman
- License: Apache-2.0 (Copyright 2026 Julius Brussee; parts released before version 3.0.0 were MIT)
- Used for: ideas only, in the `lean` setting (`skills/reprompt/references/lean.md`). RePrompt reimplements, in its own words, these ideas: the result first, no ceremony or filler, code and paths copied exactly, never dropping negations, a plain-language floor in the spirit of ASD-STE100, no arrows or invented abbreviations, one example where several show one pattern, an explicit stop condition for agentic work, one line per review finding, search results as `path:line` citations, commit messages with the intent only, and paired baseline/candidate evaluation with a quality check. No text or code from caveman is included in RePrompt.
- "Caveman" and its logos are trademarks of Julius Brussee. RePrompt is not affiliated with or endorsed by the Caveman project, and no RePrompt feature uses its name.

## ponytail

- Project: https://github.com/DietrichGebert/ponytail
- License: MIT (Copyright (c) 2026 DietrichGebert)
- Used for: ideas only, in the `lean` setting. RePrompt reimplements, in its own words, these ideas: ending an agent's reply with one or two lines on what was skipped or not checked and the risks, the smallest complete change (reuse first, no unrequested extras, skipped extras named in one line), writing the rules into each sub-agent's brief because sub-agents do not inherit them, and a setting with levels. No text or code from ponytail is included in RePrompt.
