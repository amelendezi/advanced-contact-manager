---
name: self-review
description: Before declaring any coding task done, re-read the actual diff against the rules in CLAUDE.md, the original request, and likely edge cases. Use this to catch regressions, scope creep, and forgotten requirements before handing work back.
---

# Self-review

Run this pass before you tell the user a coding task is complete. Do not skip it because the change felt small.

## 1. Re-read the diff
Look at what actually changed, not what you intended to change.
- Is there leftover debug output, commented-out code, or a stray file?
- Did an unrelated line get touched? Revert it.
- Does every new function/variable have a clear reason to exist?

## 2. Check it against CLAUDE.md
Open the project's CLAUDE.md and the active archetype/workflow rules.
- Did you follow the stated conventions (style, structure, dependency limits)?
- Did you violate any "do not" rule (e.g. no new deps, no pushing, no `latest` tags)?

## 3. Check it against the original request
- Restate what the user asked for in one sentence.
- Does the change do exactly that — no less, no unrequested extra?
- If you made an assumption, name it for the user.

## 4. Edge cases and failure modes
- Empty input, missing file, wrong type, zero/large values.
- What happens on error? Does it fail loudly and clearly?

## 5. Confirm it runs
- Run the check/build/test the archetype defines.
- If you could not run it, say so explicitly and explain why.

End by reporting what you verified and anything you could not.
