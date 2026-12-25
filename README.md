# Outverge

**So no one's cognitive boundary has to stop at their background, major, or where they grew up.**

Outverge is a bilingual (English / Chinese), local-first website that shows one unexpected question at a time, with the sources behind it and a small thing you can try on a phone. There is no account, no chatbot, and no paid AI required.

## Live demo

- English: https://outverge.apps.grok.bot/?lang=en
- 中文: https://outverge.apps.grok.bot/?lang=zh
- A/B control, same card, same language, same region, with a short letter shown first: https://outverge.apps.grok.bot/?entry=letter&lang=en
- Status: https://outverge.apps.grok.bot/api/status

The current public candidate reports `{"ok":true,"mode":"local-first","version":"v4.1.1-candidate"}`.

The default first card is a museum-label question: *Why is the small label next to a museum object often easier to understand than a textbook paragraph?*

## Why it exists

Many students only meet the fields their school, major, or hometown already put in front of them. Outverge is a first look at questions outside that circle.

Design constraints:

- **Local-first.** Notes and practice marks stay in the browser. The app does not ask you to create an account.
- **Zero login, zero paid AI.** A visitor can read a card, open a source, and try a small exercise without signing in or paying for a model.
- **Phone-first, about a minute.** The first screen is meant to be usable on a phone. The two teaching paths are written so they can be finished with a phone alone.
- **Model-neutral.** Your notes are yours. You can export them as a file and take them elsewhere. The site does not depend on one model provider.

## What is in v4.1.1

Verified against the live candidate on 2026-12-25, in a fresh browser context. These are product and engineering checks, not results from student users.

- **20 bilingual cards:** 19 in the starter pool, plus 1 in an advanced pool (an EEG signal-processing card, kept out of the first rotation).
- **49 unique URLs** were fetched and checked against the page text, not only the HTTP status. One of those 49 is an old link that appears only in a replacement note, not as a card source.
- **Source roles are labeled** so a link is not treated as proof just because it opens:
  - `direct_case` — documents the specific case or study on the card
  - `similar_case` — a real adjacent case, marked as not proof of the card's own case
  - `mechanism` — explains the underlying idea, or gives a guide
  - `site_exercise` — a small observation or practice designed by Outverge, not attributed to an external paper
- **Explore** (`/explore`) starts from five everyday actions, such as explaining a problem to a classmate or comparing reviews before buying something, plus “Not sure yet — show me around.” It is not a personality or career test.
- **Two phone-only teaching paths** (`/paths`): a step-cadence calculation that states the assumption of continuous, alternating left and right footfalls; and rewriting a jargon paragraph into a short museum label, including feedback from a real reader and a second revision.
- **Language, region, and reading comfort are separate settings.** A visitor can open similar entry points from other regions without that choice rewriting the saved region.
- **Local records** can be added, edited, deleted, cleared, and exported. A public copy of a card or path is kept separate from private notes.
- **Storage failures degrade instead of blanking the page.** `SecurityError`, `QuotaExceededError`, damaged local data, and a successful read followed by a failed write each show a temporary-save notice, and the visitor can keep going and export from memory.
- **Moving notes between sites is a file import, not an automatic cross-domain sync.** Browsers isolate `localStorage` by origin. JSON import of earlier exports was verified. In v4.1.1, an older same-origin `outverge.notes` key is also migrated into the new notes store automatically; this was checked for both older shapes (a JSON array and a JSON object), and older practice keys are archived rather than counted as completed cards.

## Engineering and verification

- Next.js (App Router) and React. The status route is statically generated. User data is kept in the browser, not in an account database.
- Unit tests use Vitest. The repository scripts are typecheck, lint, test, and production build.
- The live candidate was checked separately with Playwright in a fresh headless Chrome context, against the public URL rather than a local dev build. That run recorded zero console errors, zero uncaught page errors, and zero HTTP 4xx/5xx responses.
- The product has been built and iterated with Grok Build and Grok Bot. The source in this repository is the v4.1.1 candidate.

## Status and roadmap

- **Now:** v4.1.1 is a public candidate. Automated end-to-end checks are done. The three issues found in the v4.1 check were fixed in v4.1.1 and re-checked on the live site with an automated headless browser: same-origin migration of an older notes key now works, the header stays on one line (56px) at 390px and 360px phone widths without clipping the heading, and the storage warning on the records page now sits in the normal page flow and no longer covers the export buttons.
- **Next:** a silent observation with 3 students, on their own phones, without explaining the product. That session has not happened yet. There are no user counts, testimonials, or study results to report.
- **Later:** real “what happened afterwards” follow-up, and paths based on interviews with people who have actually taken them. Those interviews have not been collected. No founder story is filled in here.
- **License:** [MIT](LICENSE).

## Previous version

The earlier v3 baseline remains at https://horizon-615b.apps.grok.bot/?lang=en and was left unchanged when v4.1 was published.
