# Prompts for Claude Design

Shared rules: [core.md](../core.md). This file adds only what is specific to this channel.

## What it is and why prompts differ

Claude Design creates **visual work delivered as interactive code**
(HTML/CSS/JS running in the browser), not as a static image: UI prototypes and
mockups, one-pagers, landing pages and marketing material, dashboards and data
viz, up to "frontier design" with 3D, voice, video and animation. Presentations
have a dedicated type, **Slides**, which works the same way.

Two practical consequences for the prompt:

1. **The work happens through conversation and iteration.** The prompt you
   generate is the **opening brief**: Claude builds a first version on a canvas
   next to the chat, then the user refines it (see *How it gets refined*). So
   the prompt must be rich on the foundations — goal, layout, content,
   audience, brand, interaction — and not micro-optimize details that are
   better fixed later, live.
2. **The design system matters.** Claude builds with the real components of
   the organization's design system and checks on its own that the output is
   consistent. It is worth naming it in the prompt (see *Brand* below).

## Where it is used

Claude Design is an **artifact type available throughout Claude**, on all plans
(Free included).

- **In any chat** — on the web, in the desktop app or in the mobile apps: just
  ask for a design, or choose **Output → Design** (or **Slides** for a
  presentation) in the message box.
- **From the Artifacts tab** — by choosing a Design or Slides type.
- **From Claude Code** — `/design` creates and edits designs, brings a design
  into code or turns code into a navigable prototype; `/design-sync` imports
  the design system straight from the codebase.

## Key questions to fill

The official guide names four elements of a good prompt: **goal, layout,
content, audience**. The questions follow that order, plus the operational
fields. Fill them until coverage reaches the threshold (see
[core.md](../core.md), *Coverage*).

1. **Goal and artifact type** — what is being built: UI prototype/mockup,
   presentation, one-pager, landing page/marketing asset, dashboard/data viz,
   or frontier (3D/voice/video).
2. **Audience** — who will use or see it (client, team, investors, end users).
   It steers visual tone and level of finish.
3. **Layout** — how the elements are arranged: section order, columns, what
   sits at the top, navigation between screens.
4. **Content** — the concrete sections or screens and what they contain. Real
   text or data, if any, must be included or attached.
5. **Fidelity and interactivity** — static, clickable, animated, or frontier.
   The higher you go, the more it must be stated up front.
6. **Devices** — desktop only, mobile only, or responsive on mobile, tablet and
   desktop. Decide it at once: adapting later costs many rounds.
7. **Starting material** — screenshots, images, documents, a presentation
   whose style to reuse, a codebase. If it exists, attach it: Claude starts
   from there.
8. **Design system / brand** — from the `brand` setting (see *Brand*).
9. **Export or handoff** — **standard field**: where the result will end up
   (see *Export and sharing*). It changes how to set finish and structure.

When something is obvious from context, assume it and state it instead of
asking.

## Brand

Brand comes from the RePrompt setting `brand`, a brand skill name (see
[core.md](../core.md), *Settings and defaults*).

- **`brand` is set**: the prompt applies that design system and names it
  explicitly (colors, typography, components and brand rules); take exact
  values from the brand skill. If the design system is already loaded in
  Claude, just ask to apply it and, where needed, **name components by name**
  ("use the design system's Card component").
- **`brand` is null**: use no brand (neutral style) unless the user names one.
- If the user names a different brand or asks for "generic", follow that.

On Enterprise plans, design systems are off by default and must be enabled by
the owner.

## Recommended prompt structure (opening brief)

```
Goal: [artifact type] for [purpose], aimed at [audience].

Layout: [overall arrangement — section order, columns, what sits at the top,
navigation between screens].

Content:
- [section/screen 1 + what it contains]
- [section/screen 2 + what it contains]
- ...

Design system: [brand from settings, if any; otherwise neutral] — apply its
colors, typography and components [use components X and Y] and keep
everything consistent.

Fidelity and interaction: [static / clickable and navigable / with animations
/ frontier with 3D-voice-video].

Devices: [desktop / mobile / responsive on mobile, tablet and desktop],
format [e.g. 16:9].

Starting material: [attachments: screenshots, documents, reference
presentation, codebase — or "none, start from scratch"].

Export: [PPTX / PDF / Google Slides / HTML / send to Canva or another tool /
handoff to Claude Code].
```

Adjust the depth to the type: for a presentation, the slide list and each
slide's message matter; for a UI prototype, screens, states and navigation
flow; for a dashboard, metrics, charts and filters.

## How it gets refined

The first version is a starting point. The official guide says when to use
each tool — useful to suggest to the user below the prompt:

- **Chat** for structural changes: new sections, a different layout, color
  scheme, or any request that needs explaining.
- **Comments on the canvas** for single elements: "increase this button's
  padding", "turn these radio buttons into a dropdown".
- **Direct editing on the canvas** for quick visual tweaks: drag, resize,
  align.

Feedback must be concrete: "reduce the spacing between the form fields to 8px"
works, "this isn't right" does not.

## Levers that improve results

- **Show the real content**, not abstract descriptions: slide text, dashboard
  data, or the file to attach. Claude does much better with concrete content.
- **State interactivity and devices up front**: recreating animations or
  making a design responsive after the fact costs many more rounds.
- **Start simple, then add**: first the main layout and content, then
  interactions, edge cases and polish. Claude responds well to incremental
  requests.
- **Ask for variants** when the direction is unclear: "show me 2-3 layout
  alternatives" is faster than guessing.
- **Ask for a review**: Claude can check the design for accessibility,
  contrast, information hierarchy and usability.
- **Save before changing direction**: there is no version history yet, so to
  explore a different direction ask "save what we have and try a completely
  different approach".
- **One artifact per conversation**: if several things are needed
  (presentation + landing page), use one prompt and one conversation for each.
- **Close the brief as a first version**: that way Claude does not lock in
  choices the user will want to adjust with comments and direct edits.

## Export and sharing

- **Formats**: .zip, PDF, PPTX, Google Slides, standalone HTML.
- **Direct send to other tools**: Canva, Gamma, Miro, Lovable, Vercel,
  Netlify, Replit, v0, Wix, HubSpot, Base44 and Adobe tools.
- **Handoff to Claude Code**: to the local agent or to Claude Code on the web,
  which picks up from the existing design instead of a screenshot.
- **Sharing**: designs start private; you share them by giving each person
  permission to view, comment or edit.

## Examples

### Presentation (export to PPTX)

Raw input: "a deck to present Acme Ltd to a new client"

After the questions (8 slides, audience = industrial client, content known,
16:9, PPTX export), produced prompt — to be started with the **Slides** type:

```
Goal: company presentation introducing Acme Ltd, a B2B supplier of industrial
components, aimed at a new industrial client in a first sales meeting.

Layout: one slide per message, title at the top and a single idea per slide;
key figures highlighted; generous white space.

Content (8 slides):
1. Cover with logo and tagline
2. Who we are — Acme Ltd in one sentence + key figures
3. What we do — areas of activity
4. How we work — method/process
5. Case study relevant to the client's sector
6. Why Acme Ltd — 3 differentiators
7. References/client logos
8. Contacts and call to action

Design system: apply [brand from settings, if any; otherwise a clean neutral
style] (colors, typography, components) and keep all slides consistent.

Fidelity and interaction: clean static slides, with optional transition
micro-animations. Format 16:9.

Starting material: none for now, start from scratch (I'll add the final text
later).

Export: PPTX.

This is a first version to refine together.
```

### UI prototype (handoff to Claude Code)

Raw input: "a mockup of the app for managing RFQs"

After the questions (3 screens, clickable, desktop with responsive layout,
handoff to Claude Code), produced prompt:

```
Goal: clickable UI prototype of a web app for managing RFQs, meant to validate
the flow with the team before development.

Layout: fixed side navigation bar; full-width main area; filters at the top
above the tables.

Content (3 linked screens):
- RFQ dashboard: list of requests with status, filters and search
- RFQ detail: uploaded BOM, column mapping, supplier data
- Analysis: supplier comparison and metrics (e.g. Kraljic matrix)

Design system: apply [brand from settings, if any; otherwise neutral] and keep
the screens consistent.

Fidelity and interaction: clickable prototype, navigable between the three
screens, with the main interactive states (hover, selection, filters).

Devices: desktop, responsive layout.

Starting material: none, start from scratch.

Export: handoff to Claude Code (local agent), including the design intent, so
implementation can continue directly.

First version to refine together.
```
