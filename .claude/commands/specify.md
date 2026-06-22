---
description: Plan a change in depth (plan-mode style), optionally capture it as a versioned HTML specification, then implement it on a GitHub feature branch and open a PR into the default branch.
argument-hint: [what you want to build or change]
allowed-tools: Read, Grep, Glob, Edit, Write, Bash
---

# /specify — plan first, then formalize

You are running the `/specify` workflow. It mirrors Claude Code's **plan mode** — research the problem deeply, propose a concrete plan, and get explicit approval before changing anything — and adds **one extra step**: *before* the plan is approved, you offer to capture it as a formal specification document. Once the plan is approved, you carry the change out on a dedicated **GitHub feature branch** and open a **pull request** into the default branch when you're done.

**The task to plan:**
$ARGUMENTS

If `$ARGUMENTS` is empty, ask the user what they want to plan, and do nothing else until they answer.

## Operating rules (read these first)

- Nothing changes until the plan is **approved**. Before approval, do not create, modify, or delete any implementation file, and do not run any state-changing command.
- Before approval, all work is **read-only**: reading files, searching the codebase, and read-only shell such as `git status`, `git log`, `git fetch`, `find`, `cat`. The single exception is the **specification HTML file** in Step 5, written only if the user opts in.
- **Never overwrite an existing specification.** Every run that produces a spec creates a brand-new, sequentially numbered file.
- After approval, implement on a **dedicated feature branch only**. Never commit to or modify the base/default branch directly, never force-push, and **never merge the pull request** — opening the PR is where this workflow ends.
- This workflow uses `git` and the GitHub CLI (`gh`). If the repo has no GitHub remote, or `gh` is not authenticated, say so and stop before making any change.

## Step 1 — Research & analysis

Understand the request fully before proposing anything.

- Restate the goal in one or two sentences so the user can confirm you understood it.
- Explore the relevant codebase: locate the files, modules, and patterns this change touches (`Glob`/`Grep`/`Read`). Note existing conventions you should follow.
- Identify constraints, dependencies, affected interfaces, and anything that could break.
- If something genuinely blocks a good plan, ask up to a few targeted clarifying questions now. Otherwise proceed.

## Step 2 — Develop the plan

Produce a concrete, reviewable plan:

- The approach, and *why* this approach over the obvious alternatives.
- The specific files to create or change, and what changes each one gets.
- An ordered sequence of implementation steps.
- Edge cases, risks, and how the change will be verified/tested.

## Step 3 — Present the plan

Show the plan clearly and concisely. Make it easy to skim: the approach, the file-by-file changes, the step order, and the risks.

## Step 4 — Offer a formal specification (BEFORE approval)

Before asking for approval to implement, ask the user this:

> **Would you like me to capture this plan as a formal specification document?**
> - It will be saved in the `specifications/` folder.
> - It gets the **next sequence number** (`001`, `002`, `003`, …).
> - It follows **exactly the same template** every time.
> - It is a single, **completely self-contained, readable HTML file** — open it in any browser, no dependencies.
> - A **new file is created each time** — existing specifications are never modified.

Then wait for their answer. Only continue to Step 5 if they say yes.

## Step 5 — Create the specification (only if the user opted in)

1. **Ensure the folder exists.** Create `specifications/` if it isn't there.
2. **Determine the next sequence number.** List existing files matching `specifications/NNN-*.html` (three leading digits). Take the highest `NNN`, add 1, and zero-pad to three digits. If none exist, start at `001`. A quick way to find the current highest:
   ```bash
   ls specifications/ 2>/dev/null | grep -E '^[0-9]{3}-' | sort | tail -1
   ```
3. **Build a slug.** Make a short kebab-case slug from the spec title (e.g. `user-authentication`).
4. **Write a NEW file** at `specifications/<NNN>-<slug>.html` using the **Specification template** below, *verbatim* as the structure.
   - Replace **every** `{{PLACEHOLDER}}`. Leave none behind.
   - Keep all markup, classes, and styles **identical on every run** — do not change the structure, the section order, the numbering, or the styling.
   - Fill content from the plan you just developed. For sections that don't apply (e.g. no data model), write a single short line such as `<p>Not applicable for this change.</p>` rather than leaving the section empty.
   - `{{SPEC_ID}}` = `SPEC-<NNN>`. `{{SEQ}}` = `<NNN>`. `{{STATUS}}` defaults to `Draft`. Dates = today's date (ISO `YYYY-MM-DD`). For `{{AUTHOR}}`, use `git config user.name` if available, otherwise a dash.
   - For list placeholders, emit `<li>…</li>` items. For table-row placeholders, emit `<tr>…</tr>` rows matching the column headers. For prose placeholders, emit one or more `<p>`, `<ul>`, `<ol>`, or `<pre>` blocks.
5. **Confirm** the created path to the user (e.g. `specifications/001-user-authentication.html`).

## Step 6 — Approval to implement

After the spec step — whether or not a spec was created — ask the user to **approve the plan**. Proceed to Step 7 **only** once they explicitly say yes. (If the plan later changes materially and they want it re-specified, that is a **new** run producing a **new** numbered spec file, never an edit to an existing one.)

## Step 7 — Open a feature branch on GitHub

Once the plan is approved, set up an isolated branch for the work:

1. **Check preconditions.** Confirm the repo has a GitHub remote (`git remote -v`) and that the GitHub CLI is authenticated (`gh auth status`). If either is missing, tell the user exactly what's needed and stop — do not start implementing locally.
2. **Identify the base branch** instead of assuming its name. Use the repository default, e.g.:
   ```bash
   gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
   ```
   This is the branch the PR will target (typically `main`).
3. **Sync.** Run `git fetch origin`. The only expected uncommitted change at this point is the spec file from Step 5; if there are other uncommitted changes, pause and ask before continuing.
4. **Name the branch.** Use `feature/<NNN>-<slug>`, reusing the sequence number and slug from Step 5. If no spec was created, derive a kebab-case slug from the plan title and use `feature/<slug>`.
5. **Create and publish it.** Branch from the latest base, commit the spec first if one exists, then push so the branch exists on GitHub:
   ```bash
   git switch -c feature/<NNN>-<slug> origin/<base>
   # if a spec file exists:
   git add specifications/<NNN>-<slug>.html
   git commit -m "docs(spec): SPEC-<NNN> <title>"
   # publish the branch:
   git push -u origin feature/<NNN>-<slug>
   ```
6. Report the branch name and its base branch to the user.

## Step 8 — Implement on the branch

With the plan approved and the feature branch checked out, build the change:

- Make the edits described in the plan, following the existing codebase conventions you noted in Step 1. Stay within the approved scope; if you hit something that needs a material change of plan, pause and check before proceeding.
- Commit in logical units with clear messages (Conventional Commits style pairs well with a `/changelog` or `/release` flow). Push to the feature branch as you go.
- Run the project's build, tests, and linters where they exist, and fix anything you break. Summarize the results.

## Step 9 — Open a pull request

When the implementation is complete and everything is committed and pushed:

1. Confirm the branch is fully pushed (`git status` clean, then `git push`).
2. Open the PR against the base branch from Step 7:
   ```bash
   gh pr create --base <base> --head feature/<NNN>-<slug> \
     --title "<concise change title>" \
     --body "$(cat <<'EOF'
   ## Summary
   <what changed and why, in a few lines>

   ## Specification
   SPEC-<NNN> — specifications/<NNN>-<slug>.html   (omit this section if no spec was created)

   ## Key changes
   - <change 1>
   - <change 2>

   ## Testing
   <what you ran and the result>
   EOF
   )"
   ```
3. **Print the PR URL** that `gh` returns, then stop. **Do not merge the PR** — leave it open for human review. Opening the PR is the end of this workflow.

---

## Specification template

Use this file as the exact structure for every generated specification. Replace every `{{PLACEHOLDER}}` and keep everything else identical on every run.

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{SPEC_ID}} · {{TITLE}}</title>
<style>
  :root {
    --bg: #ffffff;
    --fg: #1a1d23;
    --muted: #6b7280;
    --line: #e5e7eb;
    --accent: #2563eb;
    --accent-soft: #eff6ff;
    --code-bg: #f6f7f9;
    --maxw: 820px;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--fg);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    line-height: 1.6;
    font-size: 16px;
  }
  .page { max-width: var(--maxw); margin: 0 auto; padding: 48px 24px 96px; }
  header.spec-head { border-bottom: 2px solid var(--fg); padding-bottom: 20px; margin-bottom: 32px; }
  .spec-id {
    font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
    font-size: 13px; letter-spacing: 0.06em; color: var(--muted); text-transform: uppercase;
  }
  h1 { font-size: 30px; line-height: 1.2; margin: 8px 0 16px; }
  .badge {
    display: inline-block; font-size: 12px; font-weight: 600; letter-spacing: 0.04em;
    text-transform: uppercase; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line);
  }
  .badge[data-status="Draft"]       { background: #fff7ed; color: #9a3412; border-color: #fed7aa; }
  .badge[data-status="Approved"]    { background: #ecfdf5; color: #065f46; border-color: #a7f3d0; }
  .badge[data-status="Implemented"] { background: var(--accent-soft); color: #1e40af; border-color: #bfdbfe; }
  .badge[data-status="Superseded"]  { background: #f3f4f6; color: #4b5563; border-color: var(--line); }
  table.meta { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
  table.meta td { padding: 4px 0; vertical-align: top; }
  table.meta td:first-child { width: 140px; color: var(--muted); }
  h2 { font-size: 19px; margin: 40px 0 12px; padding-bottom: 6px; border-bottom: 1px solid var(--line); }
  h3 { font-size: 13px; margin: 24px 0 8px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  p { margin: 0 0 14px; }
  ul, ol { margin: 0 0 14px; padding-left: 22px; }
  li { margin: 4px 0; }
  table.grid { width: 100%; border-collapse: collapse; margin: 8px 0 18px; font-size: 14px; }
  table.grid th, table.grid td { border: 1px solid var(--line); padding: 8px 10px; text-align: left; vertical-align: top; }
  table.grid th { background: var(--code-bg); font-weight: 600; }
  table.grid td.id { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; white-space: nowrap; color: var(--accent); }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; background: var(--code-bg); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; }
  pre { background: var(--code-bg); border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px; overflow: auto; font-size: 13px; line-height: 1.45; }
  footer { margin-top: 64px; padding-top: 16px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; }
  @media print {
    body { font-size: 12px; }
    .page { padding: 0; max-width: none; }
    h2 { page-break-after: avoid; }
    table, pre, li { page-break-inside: avoid; }
  }
</style>
</head>
<body>
<div class="page">
  <header class="spec-head">
    <div class="spec-id">{{SPEC_ID}}</div>
    <h1>{{TITLE}}</h1>
    <span class="badge" data-status="{{STATUS}}">{{STATUS}}</span>
    <table class="meta">
      <tr><td>Author</td><td>{{AUTHOR}}</td></tr>
      <tr><td>Created</td><td>{{DATE_CREATED}}</td></tr>
      <tr><td>Last updated</td><td>{{DATE_UPDATED}}</td></tr>
      <tr><td>Status</td><td>{{STATUS}}</td></tr>
    </table>
  </header>

  <section>
    <h2>1 · Summary</h2>
    <p>{{SUMMARY}}</p>
  </section>

  <section>
    <h2>2 · Context &amp; problem statement</h2>
    {{CONTEXT}}
  </section>

  <section>
    <h2>3 · Goals</h2>
    <ul>{{GOALS}}</ul>
    <h3>Non-goals</h3>
    <ul>{{NON_GOALS}}</ul>
  </section>

  <section>
    <h2>4 · Requirements</h2>
    <h3>Functional</h3>
    <table class="grid">
      <thead><tr><th>ID</th><th>Requirement</th><th>Priority</th></tr></thead>
      <tbody>{{FUNCTIONAL_REQUIREMENTS}}</tbody>
    </table>
    <h3>Non-functional</h3>
    <table class="grid">
      <thead><tr><th>ID</th><th>Requirement</th><th>Notes</th></tr></thead>
      <tbody>{{NONFUNCTIONAL_REQUIREMENTS}}</tbody>
    </table>
  </section>

  <section>
    <h2>5 · Proposed design</h2>
    {{DESIGN}}
  </section>

  <section>
    <h2>6 · Architecture &amp; components</h2>
    {{ARCHITECTURE}}
  </section>

  <section>
    <h2>7 · Data model</h2>
    {{DATA_MODEL}}
  </section>

  <section>
    <h2>8 · Implementation plan</h2>
    {{IMPLEMENTATION_PLAN}}
  </section>

  <section>
    <h2>9 · Testing &amp; validation</h2>
    {{TESTING}}
  </section>

  <section>
    <h2>10 · Risks &amp; mitigations</h2>
    <table class="grid">
      <thead><tr><th>Risk</th><th>Impact</th><th>Mitigation</th></tr></thead>
      <tbody>{{RISKS}}</tbody>
    </table>
  </section>

  <section>
    <h2>11 · Open questions</h2>
    <ul>{{OPEN_QUESTIONS}}</ul>
  </section>

  <section>
    <h2>12 · References</h2>
    {{REFERENCES}}
  </section>

  <footer>
    {{SPEC_ID}} — generated by the <code>/specify</code> workflow. This document is the source of truth for the change described above.
  </footer>
</div>
</body>
</html>
```
