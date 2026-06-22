---
name: doc-sync
description: After changing public behavior, commands, configuration, or project structure, update the README and CLAUDE.md so the docs match reality. Use this whenever a change would make existing documentation wrong or incomplete.
---

# Doc-sync

Documentation that lies is worse than none. After a change that affects how the project is used, bring the docs back in line.

## When to run
Trigger this when you have changed any of:
- A command, flag, script name, or how the project is run.
- Configuration keys, environment variables, or defaults.
- Project structure (new/moved/removed files a user would care about).
- Setup or install steps, dependencies, or prerequisites.

## What to update
1. **README** — quick start, usage examples, option lists, and any file-tree or config snippets that are now stale.
2. **CLAUDE.md** — if the working rules, archetype conventions, or available commands changed, update the relevant section so future sessions get accurate guidance.
3. **Inline help** — if there is a `--help`, comment-based help, or usage string, keep it consistent with the docs.

## How to do it well
- Change only what is now inaccurate. Do not rewrite untouched sections.
- Keep examples runnable: copy a real command and confirm it works.
- Match the existing tone and formatting of the doc.
- If something is intentionally undocumented, leave it that way.

End by listing which docs you touched and why.
