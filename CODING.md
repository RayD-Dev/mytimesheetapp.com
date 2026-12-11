# Coding guidelines

How code is written in this repository, front end and back end. Read this before adding or changing code. It is written for people and for any tool that edits this repository.

Stack rules sit beside it and win where they are more specific: [`web/STYLING.md`](web/STYLING.md), [`web/TESTING.md`](web/TESTING.md), the front-end standards in `.claude/skills/ui-e2e/references/standards.md` and the coding style in the back-end plan.

## Priorities

When two good qualities conflict, the higher one wins: **Tests, then Readable, then Defensive, then Maintainable, then Short.**

"Short" means fewer layers, files and dependencies, never denser lines.

## Readable from the code alone

A reader should understand what a file or a function does by reading it, without a comment and without looking at who calls it.

- Names say what a thing holds or does. This covers files, functions, variables, parameters and constants. Use a verb that matches what the function does: a function that finds a value is not called `fit…`.
- Avoid vague names such as `data`, `info`, `item`, `result`, `ratio`, `pad`, `w`, `me` or `links`, and a verb like `use` that readers will mistake for something else. Say what the thing is: `pixelRatio`, `signaturePad`, `largestFontSizeThatFits`.
- If a name is unclear, rename it. Do not add a comment that explains it. When someone asks what a name means, treat that as a sign to rename.
- Name a step when a line holds more than one idea. Give a magic number a name. Pull a long inline condition out into a named boolean or function.
- Split a long block into small functions named for what they do. Split by the parts the domain names, not by line count.
- Do not reuse a name in an inner scope.
- A pass that only renames or respaces must not change behaviour. Keep it in its own commit.

## Grouping and spacing

Lay code out so it reads in steps.

- Put a blank line after a guard, meaning an early `return` or `throw`.
- Put a blank line between the steps of a function: get the inputs, work out the result, act, return.
- Keep related declarations together and separate the groups with a blank line: constants from helpers, state from handlers. A comment stays with the thing it explains.
- Put one blank line between top-level declarations. Never put two in a row.
- Leave no spaces at the end of a line or on a blank line.
- In a Vue `<script setup>`, order the groups as props and emits, state, derived values, watchers and lifecycle hooks, then handlers.
- In a test file, order the groups as constants, mutable state, hooks, then helpers.

## Comments

Comment only why: a requirement link (`// FR-27: warn, never block`), or something that would otherwise mislead. Never restate what the code does, and never use a comment to excuse an unclear name.

## Write less of our own code

- Before writing something, check whether the platform, the framework or a library we already use does the job.
- If a reputable library does the job, use it, even a large one. One library per job, and no overlapping libraries.
- A new library needs a job that no existing one covers.

## Duplication

Readable beats DRY. Two similar blocks that each read clearly are better than one clever shared helper.

Use the rule of three: copy twice if it reads clearly, extract on the third use. Extract sooner when it is the same rule and changes for the same reason, such as a business rule that appears in two places.

## Defensive at the edges

Check every value where it enters: API responses, form input, the URL and values from third-party code. Then trust the types inside.

Make impossible states unrepresentable instead of guarding against them, so every branch can be tested.

## Need to know

A page or request gives a person only what they need. A denied page or response never names the restricted page, the role needed or who holds it. Restricted data is never requested for someone who may not see it.

## Language

Australian English in code, comments and docs. The contract's field names and codes stay as written.
