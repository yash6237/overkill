# Metrics

## North Star: reports acted on per week

A report counts once when its owner does something with it: someone else opens the link, they ask for the report by
email, or they request a call.

Finished reports alone would be easy to grow with curious visitors who type in made-up numbers. Leads alone would
ignore the engineer who shares the link and gets the change made, which is how the next visitor arrives. Daily users
would be meaningless: people check an LLM bill a few times a year.

## Three inputs

1. **Visits that finish a report.** Target 25%. This shows whether the form asks for numbers people have.
2. **Reports opened by a second person.** Target 20%. This is the growth loop, and the best sign that the result was
   believed.
3. **Reports over $1,000 a month in savings that ask for a call.** Target 10%. This is where Meterline earns.

## What to measure first

Reports, savings and leads are already in the database, so the third input can be read today with one query. The two
missing pieces, in order:

1. **Report opened by someone else.** One counter per report, raised when the browser does not hold the names saved
   by its creator. No cookies or tracking script needed.
2. **Where people stop in the form.** Page opened, description read, numbers corrected, report requested. How often
   people change a value the AI guessed also tells us how good the prompt is.

I would not start with a full analytics tool. Four events answer the questions above.

## When to change course

After **100 reports with more than $1,000 a month in savings**, if fewer than **3** have asked for a call, the tool is
interesting but does not sell Meterline.

I would then read those 100 reports before touching the page. If their optimised bills are small, we are attracting
the wrong companies. If the bills are large and people still leave, the savings are not believed, and testing two
models on the visitor's own prompts matters more than more traffic.
