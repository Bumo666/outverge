# Outverge

**AI has made answers more accessible. But what about the questions we never knew we could ask?**

Outverge is a bilingual (English / Chinese), local-first website that shows one unexpected question at a time, with the sources behind it and a small thing you can try on a phone. There is no account, no chatbot, and no paid AI required.

*So no one's cognitive boundary has to stop at their background, major, or where they grew up.*

**Open it:** [English](https://outverge.apps.grok.bot/?lang=en) · [中文](https://outverge.apps.grok.bot/?lang=zh)

## Three cards you can play with

Each one is an original interactive diagram that takes about a minute.

### Metro map topology

Drag a slider to morph a network between its geographic layout and its schematic map, and see what the map gives up so that it is easier to read. The three-line network is illustrative.

[Try it in English](https://outverge.apps.grok.bot/?card=v41-design-transit-map&lang=en) · [中文](https://outverge.apps.grok.bot/?card=v41-design-transit-map&lang=zh)

### Museum interpretation

*Which caption makes you look twice?* Switch between Label A and Label B on the same vintage bus ticket, notice where your eyes go, then write a caption of your own. The ticket is a sample artifact, not a museum holding. This is the default first card.

[Try it in English](https://outverge.apps.grok.bot/?card=v41-humanities-museum-label&lang=en) · [中文](https://outverge.apps.grok.bot/?card=v41-humanities-museum-label&lang=zh)

### Confounding variables

Students who visit the library more often get higher grades. Make a guess about why, then split the scatter plot into groups and see what happens to the trend. The 24 data points are fictional.

[Try it in English](https://outverge.apps.grok.bot/?card=v4-cross-confounding&lang=en) · [中文](https://outverge.apps.grok.bot/?card=v4-cross-confounding&lang=zh)

## What else is inside

- **20 bilingual cards.** 19 are in the starter pool and 1 is in an optional advanced pool. Every source is labeled by role, such as a direct case, a similar case, or a mechanism, so a link is not treated as proof just because it opens.
- **Mobile-first reading, in English and Chinese.** On the default card, the question, the ticket, and the A/B switch fit on one phone screen. Reading settings cover large text, high contrast, line spacing, and a warm paper tone.
- **The founder letter.** A [dedicated reading view](https://outverge.apps.grok.bot/letter?lang=en) with section headings and reading progress.
- **Explore.** Start from an everyday action, such as explaining a problem to a classmate, instead of a personality or career test.
- **Paths.** Two short exercises that need only a phone: estimating step cadence, and rewriting jargon as a museum label.

## Your data stays with you

- **No account.** Notes, practice marks, and settings stay in your browser.
- **Take it with you.** Export your records as Markdown or JSON, or clear them in one step.
- **Move from an earlier version.** Browsers isolate storage by site, so moving is a file import, not an automatic sync. Export a backup on the old site, then import the `.jsonl` or `.json` file on the Records page.
- **If storage is blocked or full,** the app shows a notice and keeps working, so you can still export before you leave.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run typecheck` | Checks TypeScript types |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the Vitest unit tests |
| `npm run build` | Creates the production build |

## Design and engineering

- Built with Next.js (App Router) and React. Pages are statically generated, and there is no user database.
- The interface follows [DESIGN.md](DESIGN.md), which records the type, spacing, color, touch-target, and safe-area rules, along with the deliberate exceptions.
- Built and iterated with Grok Build and Grok Bot.

## Status

- **Now: v4.2.1.** This release tightens the phone first screen, quiets the instructional labels, and clarifies backup migration. The [status endpoint](https://outverge.apps.grok.bot/api/status) reports the deployed version.
- **Content checks:** the 49 unique URLs in the content pack were checked against the page text, not only the HTTP status. These are product checks, not results from users.
- **Next:** a silent observation with 3 students on their own phones. It has not happened yet, so there are no user counts, testimonials, or study results to report.
- **Later:** follow-up on what happened afterwards, and paths based on interviews with people who have taken them. Those interviews have not been collected.

## License

[MIT](LICENSE)
