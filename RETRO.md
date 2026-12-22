# Retro

> TODO (Yash): this is a Day 1 draft based on what happened in the repository. Rewrite it in your own words, finish
> questions 3 and 5, and remove this note before submitting.

## 1. The hardest bug

A report would save successfully, and the page for it would say "Nothing at this link".

It was hard because it came and went. My first full run through the browser worked. The second run, a few minutes later,
failed. All tests passed both times.

Saving worked and reading did not, so the question was whether the page and the API were looking at the same data. In
development the database is PGlite, a Postgres that runs inside the Node process and writes to a folder. The connection was kept in a
variable in one module, which looks like one shared connection. But Next.js loads that module separately for pages and
for API routes. So there were two databases using one folder, and neither saw what the other wrote later. The first run
had worked only because the page opened its copy after the report was written.

Keeping the connection on `globalThis` fixed it, or seemed to. The next run failed in a new way: the database would not
start at all. The most likely reason is that the two copies had already damaged the folder by writing to it together. I
moved the folder away instead of trusting it, then wrote a script that saves reports, kills the server without warning,
starts it again and reads everything back, twice. That passed.

The tests could not have caught this, because they use one in-memory database in one process. Production would not have
had the bug either, since Neon is a separate server. But anyone who cloned the repository and followed the README would
have hit it within a minute.

## 2. A decision I reversed

How to draw the savings chart, which is the picture people will screenshot.

The plan was one bar for the whole bill, cut into coloured pieces: one colour each for cheaper models, batch, caching and
routing. The four colours were chosen and checked for colour-blind readers before any of the page existed.

When it was time to build the page, that chart had a problem. A single bar shows how big each piece is, but the point of
our method is the order: each saving is worked out on what the previous one left. The bar hid that. It also needed a
legend, so a reader would look back and forth between colours and names to learn something the names could say directly.

So the chart became a waterfall. It starts with today's bill, each row removes one piece from where the last row stopped,
and the final row is the optimised bill. Each row has its name on the left and its amount on the right. Position and text
now do the work colour was supposed to do, so the four colours went away. Everything removed has the same black and yellow
stripes, and those stripes became the look of the whole product, including the image shown when a link is shared.

The cost is height: five or six rows take more space on a phone than one bar. I think that is worth it, because a reader
can now check the subtraction for themselves, line by line.

What I take from this is to decide what a chart has to prove before choosing how it looks.

## 3. How the intake prompt changed

TODO (Yash): finish this after running real descriptions against the live API. The question asks for one input that broke
an early version. What is known so far, from tests and not from the live model:

The intake marks every value the user did not state. The prompt asks the model to list them, but a model can leave that
list empty, so the code checks as well: if the description contains no numbers, every numeric field is marked as a guess.

The input that broke the first version of that check was "We run a support bot on GPT-4o." The check looked for any
digit and found the 4 in the model's name. So a description with no volume at all would have shown 10,000 requests a month
as if the user had said it. Model names are now removed before the check.

## 4. How I used AI tools

I used Claude Code for most of this project: it wrote most of the code, the tests and the first drafts of the documents,
and collected prices and benchmark scores from the source pages. The product also calls Claude, for one task.

What it was not trusted with:

- **Prices from memory.** Models confidently remember old prices. Every price was read from the provider's page that day,
  has a link in PRICING_SOURCES.md, and is compared with the code by a test.
- **Recommendations inside the product.** No model takes part in the maths.
- **Customer conversations, hours and ratings.** Those are mine to do and write.

One time it was wrong: after building the pages it wrote a browser script to check them, and the script reported that the
methodology page fitted a phone screen, with zero overflow. The screenshot showed a page more than twice as wide as the
phone. The script had compared the page with a width that grows along with the page in mobile mode, so it could never have
failed. The layout and the script were both fixed. A check that cannot fail is worse than no check, because you stop
looking.

It made a smaller mistake of the same kind the same day: it replaced a configuration file and dropped the line that turns
on Tailwind. The build still said "compiled successfully", and only the warnings above that line showed the styles were
missing.

On Day 2 it reported "lint, type-check and tests pass" and pushed. The first CI run on GitHub failed the type-check:
`LayoutProps` and `PageProps` did not exist. Next.js writes those types into `.next` during a build, and they were
lying around on my machine from earlier builds, so the local check was quietly using leftovers. The fix was to run
`next typegen` before `tsc`, and the proof was a fresh clone with no `.next` folder passing the same command. The lesson
is the same as above: a check that passes on my machine has only proved that my machine is in a good state.

TODO (Yash): add a mistake that you caught yourself.

## 5. Self-rating

TODO (Yash): rate yourself from 1 to 10 with one sentence each.

- Discipline:
- Code quality:
- Design sense:
- Problem-solving:
- Product thinking:
