---
description: Cut a release from the default branch (main). Verifies local and remote are in sync, computes the next semver version from a patch/minor/major bump (default patch), then creates an annotated tag and a GitHub release.
argument-hint: [patch|minor|major]
allowed-tools: Read, Grep, Glob, Bash
---

# /release — tag and publish a release from main

Create a release from whatever is currently on the release branch: bump the version, create an annotated git tag, push it, and publish a GitHub release.

**Requested bump:**
$ARGUMENTS

Normalize that value (trim, lowercase). Then:
- empty → treat as **`patch`**
- exactly `patch`, `minor`, or `major` → use it
- anything else → stop and tell the user the only valid arguments are `patch`, `minor`, or `major`. Do not guess.

## Operating rules

- The **only** changes this command makes are: creating one annotated tag, pushing that tag, and creating one GitHub release. Nothing else.
- **Never** force-push, never overwrite or delete an existing tag or release, never push commits to the release branch, never modify the working tree or any file, and never change the checked-out branch.
- This is a **publishing** action. Compute the new version, show the user exactly what will be created, and get explicit confirmation **before** tagging, pushing, or releasing (Step 5).
- Uses `git` and the GitHub CLI (`gh`). If the repo has no GitHub remote, or `gh` is not authenticated, say so and stop.
- If any precondition fails (not in sync, tag already exists, etc.), stop with a clear explanation. Do not try to "fix" it automatically — synchronizing the branch is the user's call.

## Step 1 — Preconditions

- Confirm this is a git repo with a GitHub remote (`git remote -v`) and that `gh auth status` succeeds. If not, report what's missing and stop.

## Step 2 — Identify the release branch and refresh

- Determine the release branch — the repository's default branch, normally `main`:
  ```bash
  gh repo view --json defaultBranchRef --jq .defaultBranchRef.name 2>/dev/null \
    || git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null
  ```
  Call it `<branch>`.
- Refresh refs and tags so the comparison and version lookup are accurate:
  ```bash
  git fetch origin --tags --prune
  ```

## Step 3 — Verify local and remote are synchronized

The release tags the committed tip of `<branch>`, so local `<branch>` and `origin/<branch>` must point at the **same commit** before proceeding.

```bash
LOCAL=$(git rev-parse "<branch>")
REMOTE=$(git rev-parse "origin/<branch>")
```

- If `LOCAL == REMOTE` → in sync, continue.
- If local is **ahead** (unpushed commits) → stop; tell the user to push `<branch>` first.
- If local is **behind** → stop; tell the user to pull/fast-forward `<branch>` first.
- If they have **diverged** → stop; tell the user to reconcile `<branch>` first.

Do not push or pull on the user's behalf. If there are uncommitted changes on `<branch>`, note that they won't be part of the release (the tag captures committed history only), but this isn't a blocker.

## Step 4 — Compute the version

1. **Find the current version** — the highest existing semver tag:
   ```bash
   git tag --list --sort=-v:refname | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | head -n1
   ```
   Parse it into `MAJOR`, `MINOR`, `PATCH`. If there is no matching tag, use the baseline `v0.0.0` (i.e. MAJOR=0, MINOR=0, PATCH=0).
2. **Apply the bump** (mind the resets):
   - `patch` → `PATCH + 1`. MAJOR and MINOR unchanged.
   - `minor` → `MINOR + 1`, **PATCH reset to 0**. MAJOR unchanged.
   - `major` → `MAJOR + 1`, **MINOR and PATCH reset to 0**.
3. The new tag is `v{MAJOR}.{MINOR}.{PATCH}`.

   Worked example, starting from `v1.2.1`:
   | bump  | result   |
   |-------|----------|
   | patch | `v1.2.2` |
   | minor | `v1.3.0` |
   | major | `v2.0.0` |

   First-ever release (no existing tag), derived from the `v0.0.0` baseline: `patch` → `v0.0.1`, `minor` → `v0.1.0`, `major` → `v1.0.0`.
4. **Collision guard:** if the computed tag already exists locally or on the remote, stop — do not overwrite it.

## Step 5 — Confirm before publishing

Show the user exactly what will happen and wait for an explicit yes:

> **Ready to release**
> - Bump: `<patch|minor|major>`
> - Version: `<current>` → **`<new>`**
> - Branch: `<branch>` (in sync with `origin/<branch>`)
> - Tagging commit: `<short SHA>` — `<commit subject>`
>
> This will create and push the tag and publish a GitHub release. Proceed?

Only continue if they confirm.

## Step 6 — Create the tag and release

```bash
COMMIT=$(git rev-parse "<branch>")
git tag -a "<new>" "$COMMIT" -m "Release <new>"
git push origin "<new>"
gh release create "<new>" --title "<new>" --generate-notes --verify-tag
```

- The tag is **annotated** (carries tagger, date, and message).
- `--generate-notes` builds release notes from the merged PRs and commits since the previous release.
- `--verify-tag` makes `gh` use the tag you just pushed rather than creating a new one.

## Step 7 — Report

Confirm the released version, the tagged commit, and the GitHub release URL that `gh` returned (or `gh release view "<new>" --web`). Do not merge, delete, or modify anything further.
