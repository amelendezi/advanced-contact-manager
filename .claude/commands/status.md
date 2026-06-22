---
description: Read-only "where did I leave off" briefing. Scans all local and remote branches, the working tree, stashes, and open PRs, then recommends where to resume.
argument-hint: [optional: a branch to focus the recommendation on]
allowed-tools: Read, Grep, Glob, Bash
---

# /status — where did I leave off?

You've just come back to your desk. Past-you may have left work mid-flight — half-finished changes, an unpushed branch, a PR waiting to merge — and forgotten the details. Your job is to **reconstruct the state of this repository across every branch, local and remote**, figure out what past-you was most likely doing, and tell them clearly where to pick back up.

Optional focus:
$ARGUMENTS

If `$ARGUMENTS` names a branch, still scan everything, but tailor the headline and recommendation toward that branch. If it's empty, cover the whole repo.

## Read-only contract (this command never changes anything)

- **Do not modify a single thing.** No `commit`, `push`, `pull`, `merge`, `rebase`, `reset`, `revert`, `cherry-pick`, no `switch`/`checkout` that changes the working tree or current branch, no `stash`/`stash pop`/`stash drop`/`stash apply`, no branch or tag create/delete, and no `gh pr create`/`merge`/`close`/`edit`. You only **inspect and report**.
- The only commands that touch anything are `git fetch --all --prune` (refreshes remote-tracking refs and tidies stale ones — it does not alter your local branches, commits, or working tree) and **read-only** `gh` queries.
- **Leave the user exactly where they were** — never change the checked-out branch.
- If this isn't a git repository, say so and stop. If `gh` is missing or not authenticated, continue with the git-only picture and note that PR/CI details were skipped. If the repo has no commits yet, say that plainly.
- Everything below is a recommendation. **You describe the next commands; you do not run them.** Mutating actions are for other commands (`/specify`, a commit, `gh pr ...`) once the user decides.

## Step 1 — Refresh and orient

- `git fetch --all --prune` to get an accurate view of the remote.
- Find the base/default branch instead of assuming its name:
  ```bash
  gh repo view --json defaultBranchRef --jq .defaultBranchRef.name 2>/dev/null \
    || git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null
  ```
  Treat that branch (typically `main`) as the reference point for "ahead/behind" and "merged?".

## Step 2 — Where you were sitting (current branch)

This is the strongest "left off" signal — start here.

- Current branch (`git branch --show-current`); flag if HEAD is **detached**.
- **In-progress operation** — the biggest red flag. Run `git status` and note any merge, interactive rebase, cherry-pick, revert, or bisect in progress. Confirm with:
  ```bash
  for f in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply BISECT_LOG; do
    test -e "$(git rev-parse --git-path $f)" && echo "in progress: $f"
  done
  ```
- **Working tree:** `git status --short --branch` — summarize staged / unstaged / untracked counts and name the notable files (what you were actually editing).
- **Ahead/behind upstream:** from `git status -sb`, or `git rev-list --left-right --count @{upstream}...HEAD 2>/dev/null`.
- **Stashes:** `git stash list --date=relative` — surface each with its message and age ("you stashed something here 2 days ago").

## Step 3 — Every branch, local and remote

- List all branches by most recent activity (freshest first = likely where you were):
  ```bash
  git for-each-ref --sort=-committerdate refs/heads refs/remotes \
    --format='%(refname:short)|%(committerdate:relative)|%(authorname)|%(contents:subject)|%(upstream:track)'
  ```
- For each local branch, compute ahead/behind the base: `git rev-list --left-right --count <base>...<branch>`.
- Merged vs not: `git branch --merged <base>` and `git branch --no-merged <base>`.
- Flag, per branch:
  - **Unpushed commits** — local branch ahead of its remote, or with no upstream at all (work at risk of being lost).
  - **Ahead of `<base>` and unmerged, with no open PR** — a merge candidate.
  - **Remote branches with no local checkout** — pushed work you don't have locally here.
- Don't dump everything. Prioritize branches that are unmerged, ahead, have unpushed commits, or were active recently. Collapse long-stale, fully-merged branches into a one-line count.

## Step 4 — Pull requests & CI (skip gracefully if `gh` is unavailable)

- A quick human view: `gh pr status`.
- Structured detail when you need it:
  ```bash
  gh pr list --state open \
    --json number,title,headRefName,isDraft,mergeable,reviewDecision,statusCheckRollup,updatedAt
  ```
- For each open PR report: number, title, head branch, draft?, review decision, checks (passing / failing / pending), and mergeable state. Then classify it:
  - **Ready to merge** — approved + checks green + mergeable.
  - **Waiting on you** — changes requested, or failing checks on your branch.
  - **Waiting on others** — review required.
- Optionally, recent CI on the current branch: `gh run list --branch <current> --limit 5`.

## Step 5 — Recent activity (jog the memory)

A short timeline of the last ~10 commits across all branches, with relative dates, to help reconstruct what you were doing:
```bash
git log --all --date=relative --pretty='%h %ad %d %s' -n 10
```

## Output — the briefing

Write it for someone re-orienting after time away. Address the user directly. **Skip any section that has nothing noteworthy** — don't pad with "Stash: none." Keep it skimmable.

- **Where you left off** — 1–3 sentences. The single most likely thing past-you was doing: usually the branch with uncommitted changes; failing that, the most recently committed branch. Name it and describe its state.
- **Right here, right now** — current branch; any in-progress operation; working-tree summary with the notable files; ahead/behind upstream; stashes.
- **Needs your attention** — the actionable list, each item naming the branch/PR and the concrete next move (commit these / push that / open a PR / this PR is ready / checks are failing).
- **Branch landscape** — compact, local + remote, sorted by last activity: name, last commit (relative date + author + subject), ahead/behind `<base>`, merged?. Active/unmerged/unpushed branches first; stale-and-merged collapsed to a count.
- **Recent activity** — the timeline from Step 5.
- **▶ Recommended next step** — the prioritized recommendation. Lead with **one** clear action, then runners-up. Give the exact commands to run, but do not run them.

### Priority order for the recommendation

1. An **in-progress operation** (mid-merge / rebase / cherry-pick / revert / bisect) — finish or abort it before anything else.
2. **Uncommitted changes** on the current branch — review and commit (or stash) so context isn't lost.
3. **Unpushed local commits** — push them (at risk of being lost).
4. **PRs ready to merge** (approved + green).
5. **PRs needing your attention** (changes requested / failing checks).
6. **Unmerged feature branches ahead of `<base>` with no PR** — open one.
7. **Behind `<base>`** — fetch/rebase or pull to catch up.
8. **Cleanup** (stale or already-merged local branches) — lowest priority, mention briefly.

If everything is clean — on `<base>`, nothing uncommitted, nothing unpushed, no open PRs needing action — say so plainly and point to the most recent work for context, so the user knows there's nothing hanging.

End by offering to drill into any single item. Take no action yourself.
